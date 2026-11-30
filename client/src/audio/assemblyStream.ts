export interface AssemblyTurnResult {
  transcript: string;
  confidence: number;
  ambientNoiseHigh: boolean;
}

export interface AssemblyStreamController {
  finish: () => Promise<AssemblyTurnResult>;
  abort: () => void;
}

interface AssemblyWord {
  text: string;
  confidence?: number;
}

interface AssemblyMessage {
  type?: string;
  turn_order?: number;
  transcript?: string;
  end_of_turn?: boolean;
  words?: AssemblyWord[];
  error?: string;
}

export async function startAssemblyStream(callbacks: {
  onInterimTranscript: (text: string) => void;
  onRmsUpdate: (rms: number) => void;
  onError: (reason: string) => void;
}): Promise<AssemblyStreamController> {
  // Capture mic & AudioContext immediately while still close to the user gesture
  const streamPromise = navigator.mediaDevices.getUserMedia({
    audio: {
      channelCount: 1,
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true
    }
  });
  const tokenPromise = fetch("/api/stt-token").then(async (res) => {
    if (!res.ok) {
      throw new Error(`STT token error: ${await res.text()}`);
    }
    return (await res.json()) as { token: string };
  });

  const audioCtx = new AudioContext({ sampleRate: 16000, latencyHint: "interactive" });
  if (audioCtx.state === "suspended") {
    await audioCtx.resume().catch(() => undefined);
  }

  const [stream, tokenData] = await Promise.all([streamPromise, tokenPromise]);
  await audioCtx.audioWorklet.addModule("/pcm-processor.js");

  const source = audioCtx.createMediaStreamSource(stream);
  const worklet = new AudioWorkletNode(audioCtx, "pcm-processor");
  // Connect via silent GainNode so worklet ticks without echoing mic to speakers
  const silentGain = audioCtx.createGain();
  silentGain.gain.value = 0;

  const wsUrl = `wss://streaming.assemblyai.com/v3/ws?token=${encodeURIComponent(
    tokenData.token
  )}&sample_rate=16000&speech_model=assemblyai-stt-3-7-realtime-agent&encoding=pcm_s16le`;

  const ws = new WebSocket(wsUrl);
  ws.binaryType = "arraybuffer";

  const turnsByOrder = new Map<number, string>();
  const wordsByOrder = new Map<number, AssemblyWord[]>();
  const pendingAudioChunks: ArrayBuffer[] = [];

  let highRmsFrames = 0;
  let totalRmsFrames = 0;
  let closed = false;
  let finishing = false;
  let resolveFinish: ((res: AssemblyTurnResult) => void) | null = null;

  const buildCombinedTranscript = () =>
    Array.from(turnsByOrder.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([, txt]) => txt.trim())
      .filter(Boolean)
      .join(" ")
      .trim();

  const cleanup = () => {
    if (closed) return;
    closed = true;
    try {
      worklet.disconnect();
      silentGain.disconnect();
      source.disconnect();
    } catch {
      // ignore disconnect errors
    }
    stream.getTracks().forEach((t) => t.stop());
    audioCtx.close().catch(() => undefined);
    if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
      ws.close();
    }
  };

  const computeResult = (): AssemblyTurnResult => {
    const transcript = buildCombinedTranscript();
    const allWords = Array.from(wordsByOrder.values()).flat();
    const confs = allWords
      .map((w) => w.confidence)
      .filter((c): c is number => typeof c === "number");
    const avgConfidence =
      confs.length > 0
        ? confs.reduce((acc, c) => acc + c, 0) / confs.length
        : transcript
        ? 0.9
        : 0.2;
    const ambientNoiseHigh =
      totalRmsFrames > 0 && highRmsFrames / totalRmsFrames > 0.35;

    return {
      transcript,
      confidence: avgConfidence,
      ambientNoiseHigh
    };
  };

  // Start capturing audio immediately so words spoken during WS handshake are buffered
  worklet.port.onmessage = (event) => {
    const { pcm, rms } = event.data as { pcm: ArrayBuffer; rms: number };
    totalRmsFrames += 1;
    if (rms > 0.12) highRmsFrames += 1;
    callbacks.onRmsUpdate(rms);
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(pcm);
    } else if (ws.readyState === WebSocket.CONNECTING && pendingAudioChunks.length < 40) {
      pendingAudioChunks.push(pcm);
    }
  };

  source.connect(worklet);
  worklet.connect(silentGain);
  silentGain.connect(audioCtx.destination);

  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("AssemblyAI WS connect timeout")), 5000);
    ws.onopen = () => {
      clearTimeout(timer);
      while (pendingAudioChunks.length > 0) {
        const chunk = pendingAudioChunks.shift();
        if (chunk && ws.readyState === WebSocket.OPEN) {
          ws.send(chunk);
        }
      }
      resolve();
    };
    ws.onerror = () => {
      clearTimeout(timer);
      reject(new Error("AssemblyAI WebSocket connection failed"));
    };
  });

  ws.onmessage = (event) => {
    try {
      const msg = JSON.parse(String(event.data)) as AssemblyMessage;
      if (msg.type === "Turn") {
        const order = typeof msg.turn_order === "number" ? msg.turn_order : 0;
        if (typeof msg.transcript === "string") {
          turnsByOrder.set(order, msg.transcript);
          callbacks.onInterimTranscript(buildCombinedTranscript());
        }
        if (Array.isArray(msg.words) && msg.words.length > 0) {
          wordsByOrder.set(order, msg.words);
        }
        if (finishing && msg.end_of_turn && resolveFinish) {
          const resolver = resolveFinish;
          resolveFinish = null;
          cleanup();
          resolver(computeResult());
        }
      } else if (msg.type === "Termination" && resolveFinish) {
        const resolver = resolveFinish;
        resolveFinish = null;
        cleanup();
        resolver(computeResult());
      } else if (msg.type === "Error" || msg.error) {
        callbacks.onError(msg.error ?? "AssemblyAI streaming error");
      }
    } catch {
      // ignore non-JSON frames
    }
  };

  ws.onerror = () => {
    callbacks.onError("AssemblyAI stream error");
  };

  return {
    finish: () =>
      new Promise<AssemblyTurnResult>((resolve) => {
        finishing = true;
        worklet.port.postMessage({ type: "flush" });

        setTimeout(() => {
          try {
            worklet.disconnect();
            source.disconnect();
          } catch {
            // ignore
          }
          if (ws.readyState === WebSocket.OPEN) {
            resolveFinish = resolve;
            ws.send(JSON.stringify({ type: "ForceEndpoint" }));
            ws.send(JSON.stringify({ type: "Terminate" }));
            setTimeout(() => {
              if (resolveFinish) {
                const resolver = resolveFinish;
                resolveFinish = null;
                cleanup();
                resolver(computeResult());
              }
            }, 2000);
          } else {
            const result = computeResult();
            cleanup();
            resolve(result);
          }
        }, 60);
      }),
    abort: () => {
      cleanup();
    }
  };
}
