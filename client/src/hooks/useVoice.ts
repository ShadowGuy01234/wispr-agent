import { useCallback, useEffect, useRef, useState } from "react";
import { startAssemblyStream, type AssemblyStreamController } from "../audio/assemblyStream";
import { playEarcon } from "../audio/earcons";
import { type NoiseMonitorHandle } from "../audio/noiseMonitor";

export type SttEngineMode = "assemblyai" | "web-speech";
export type TtsEngineMode = "assemblyai" | "browser";
export type SpeechLang = "en-IN" | "hi-IN";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike extends Event {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
}

interface SpeechRecognitionLike extends EventTarget {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

interface UseVoiceOptions {
  sttMode: SttEngineMode;
  ttsMode: TtsEngineMode;
  disabled: boolean; // True on PAYMENT screen
  onUtteranceComplete: (result: {
    transcript: string;
    confidence: number;
    ambientNoiseHigh: boolean;
  }) => void;
  onFallbackNotice: (notice: string) => void;
}

export function useVoice({
  sttMode,
  ttsMode,
  disabled,
  onUtteranceComplete,
  onFallbackNotice
}: UseVoiceOptions) {
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState("");
  const [rmsLevel, setRmsLevel] = useState(0);
  const [speechLang, setSpeechLang] = useState<SpeechLang>("en-IN");
  const [speechRate, setSpeechRate] = useState<number>(1.0);
  const [micDeniedOrUnsupported, setMicDeniedOrUnsupported] = useState(false);

  const isListeningRef = useRef(false);
  const stopRequestedRef = useRef(false);
  const startupPromiseRef = useRef<Promise<void> | null>(null);
  const assemblyCtrlRef = useRef<AssemblyStreamController | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const noiseMonitorRef = useRef<NoiseMonitorHandle | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const webSpeechResultRef = useRef<{ transcript: string; confidence: number }>({
    transcript: "",
    confidence: 1.0
  });
  const webSpeechEndedRef = useRef<((res: { transcript: string; confidence: number }) => void) | null>(null);
  const ttsAbortRef = useRef<AbortController | null>(null);
  const ttsAudioRef = useRef<HTMLAudioElement | null>(null);
  const ttsUrlRef = useRef<string | null>(null);

  const cancelSpeech = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    if (ttsAbortRef.current) {
      ttsAbortRef.current.abort();
      ttsAbortRef.current = null;
    }
    if (ttsAudioRef.current) {
      ttsAudioRef.current.pause();
      ttsAudioRef.current.currentTime = 0;
      ttsAudioRef.current = null;
    }
    if (ttsUrlRef.current) {
      URL.revokeObjectURL(ttsUrlRef.current);
      ttsUrlRef.current = null;
    }
    setIsSpeaking(false);
  }, []);

  const speakWithBrowser = useCallback(
    (text: string, overrideRate?: number) => {
      if (disabled || !text.trim()) return;
      if (typeof window === "undefined" || !("speechSynthesis" in window)) return;

      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      const voices = window.speechSynthesis.getVoices();
      const preferred =
        voices.find((v) => v.lang === speechLang) ||
        voices.find((v) => v.lang === "en-IN" || v.lang === "hi-IN") ||
        voices[0];
      if (preferred) {
        utterance.voice = preferred;
      }
      utterance.lang = speechLang;
      utterance.rate = overrideRate ?? speechRate;
      utterance.pitch = 1.0;

      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);

      window.speechSynthesis.speak(utterance);
    },
    [disabled, speechLang, speechRate]
  );

  const speak = useCallback(
    (text: string, overrideRate?: number) => {
      if (disabled || !text.trim()) return;
      cancelSpeech();

      if (ttsMode !== "assemblyai") {
        speakWithBrowser(text, overrideRate);
        return;
      }

      const controller = new AbortController();
      ttsAbortRef.current = controller;
      setIsSpeaking(true);

      void (async () => {
        try {
          const resp = await fetch("/api/tts", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text }),
            signal: controller.signal
          });

          if (!resp.ok) {
            throw new Error(`HTTP ${resp.status}`);
          }

          const blob = await resp.blob();
          if (controller.signal.aborted) return;

          const url = URL.createObjectURL(blob);
          ttsUrlRef.current = url;

          const audio = new Audio(url);
          audio.playbackRate = overrideRate ?? speechRate;
          ttsAudioRef.current = audio;

          audio.onended = () => {
            if (ttsAudioRef.current === audio) {
              ttsAudioRef.current = null;
            }
            if (ttsUrlRef.current === url) {
              URL.revokeObjectURL(url);
              ttsUrlRef.current = null;
            }
            setIsSpeaking(false);
          };

          audio.onerror = () => {
            setIsSpeaking(false);
          };

          await audio.play();
        } catch (err) {
          if (controller.signal.aborted) return;
          if (err instanceof DOMException && err.name === "AbortError") return;
          setIsSpeaking(false);
          onFallbackNotice("AssemblyAI TTS unavailable - using Browser Speech for this turn.");
          speakWithBrowser(text, overrideRate);
        }
      })();
    },
    [cancelSpeech, disabled, onFallbackNotice, speakWithBrowser, speechRate, ttsMode]
  );

  // Immediately silence everything when disabled (Payment Silence Lock)
  useEffect(() => {
    if (!disabled) return;
    cancelSpeech();
    if (isListeningRef.current) {
      isListeningRef.current = false;
      setIsListening(false);
      assemblyCtrlRef.current?.abort();
      assemblyCtrlRef.current = null;
      recognitionRef.current?.abort();
      recognitionRef.current = null;
      noiseMonitorRef.current?.stop();
      noiseMonitorRef.current = null;
      micStreamRef.current?.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
  }, [disabled, cancelSpeech]);

  const startWebSpeech = useCallback(() => {
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionLike })
        .webkitSpeechRecognition;

    if (!SpeechRec) {
      setMicDeniedOrUnsupported(true);
      onFallbackNotice(
        "Browser Speech Recognition unavailable - use the typed input below or Demo Lab."
      );
      isListeningRef.current = false;
      setIsListening(false);
      return;
    }

    const rec = new SpeechRec();
    rec.lang = speechLang;
    rec.interimResults = true;
    rec.continuous = true;
    rec.maxAlternatives = 3;
    webSpeechResultRef.current = { transcript: "", confidence: 0 };

    rec.onresult = (event) => {
      let full = "";
      let bestConfidence = 0;
      for (let i = 0; i < event.results.length; i++) {
        const res = event.results[i];
        const alt = res[0];
        full += `${alt.transcript} `;
        if (res.isFinal && typeof alt.confidence === "number" && alt.confidence > 0) {
          bestConfidence = alt.confidence;
        }
      }
      const trimmed = full.trim();
      webSpeechResultRef.current = {
        transcript: trimmed,
        confidence: bestConfidence
      };
      setInterimTranscript(trimmed);
      setRmsLevel(trimmed ? 0.08 : 0.03);
    };

    rec.onerror = (event) => {
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        setMicDeniedOrUnsupported(true);
        onFallbackNotice("Microphone access blocked - use typed fallback below.");
      } else if (event.error === "audio-capture") {
        onFallbackNotice("No microphone detected or mic is busy.");
      }
    };

    rec.onend = () => {
      if (webSpeechEndedRef.current) {
        const resolver = webSpeechEndedRef.current;
        webSpeechEndedRef.current = null;
        resolver(webSpeechResultRef.current);
      }
    };

    recognitionRef.current = rec;
    try {
      rec.start();
    } catch {
      isListeningRef.current = false;
      setIsListening(false);
    }
  }, [onFallbackNotice, speechLang]);

  const startListening = useCallback(async () => {
    if (disabled || isListeningRef.current) return;

    // Barge-in: synchronously stop TTS before activating microphone
    cancelSpeech();
    playEarcon("micOpen");

    stopRequestedRef.current = false;
    isListeningRef.current = true;
    setIsListening(true);
    setInterimTranscript("");
    setRmsLevel(0);

    const startup = (async () => {
      if (sttMode === "assemblyai") {
        try {
          const ctrl = await startAssemblyStream({
            onInterimTranscript: (t) => setInterimTranscript(t),
            onRmsUpdate: (rms) => setRmsLevel(rms),
            onError: () => {
              onFallbackNotice("AssemblyAI stream interrupted - switched to Browser Web Speech.");
            }
          });
          if (stopRequestedRef.current) {
            assemblyCtrlRef.current = ctrl;
            return;
          }
          assemblyCtrlRef.current = ctrl;
          return;
        } catch {
          if (stopRequestedRef.current) return;
          onFallbackNotice("AssemblyAI unavailable - using Browser Web Speech for this turn.");
        }
      }

      if (!stopRequestedRef.current) {
        startWebSpeech();
      }
    })();

    startupPromiseRef.current = startup;
    await startup;
    startupPromiseRef.current = null;
  }, [disabled, cancelSpeech, sttMode, startWebSpeech, onFallbackNotice]);

  const stopListening = useCallback(async () => {
    if (!isListeningRef.current) return;
    stopRequestedRef.current = true;
    isListeningRef.current = false;
    setIsListening(false);
    playEarcon("micClose");

    // Wait for async mic/WS startup if user released before connection finished
    if (startupPromiseRef.current) {
      await startupPromiseRef.current.catch(() => undefined);
    }

    if (assemblyCtrlRef.current) {
      const ctrl = assemblyCtrlRef.current;
      assemblyCtrlRef.current = null;
      const res = await ctrl.finish();
      setRmsLevel(0);
      setInterimTranscript("");
      onUtteranceComplete(res);
      return;
    }

    const noiseHigh = noiseMonitorRef.current?.isAmbientNoiseHigh() ?? false;
    noiseMonitorRef.current?.stop();
    noiseMonitorRef.current = null;
    micStreamRef.current?.getTracks().forEach((t) => t.stop());
    micStreamRef.current = null;
    setRmsLevel(0);

    const rec = recognitionRef.current;
    recognitionRef.current = null;
    if (!rec) {
      setInterimTranscript("");
      return;
    }

    const result = await new Promise<{ transcript: string; confidence: number }>((resolve) => {
      webSpeechEndedRef.current = resolve;
      try {
        rec.stop();
      } catch {
        resolve(webSpeechResultRef.current);
      }
      setTimeout(() => {
        if (webSpeechEndedRef.current) {
          const r = webSpeechEndedRef.current;
          webSpeechEndedRef.current = null;
          r(webSpeechResultRef.current);
        }
      }, 900);
    });

    setInterimTranscript("");
    onUtteranceComplete({
      transcript: result.transcript,
      confidence: result.confidence,
      ambientNoiseHigh: noiseHigh
    });
  }, [onUtteranceComplete]);

  // Global Spacebar Hold-to-Talk listener (disabled in inputs and on PAYMENT screen)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (disabled || e.code !== "Space" || e.repeat) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select" || target?.isContentEditable) {
        return;
      }
      e.preventDefault();
      void startListening();
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code !== "Space") return;
      if (isListeningRef.current) {
        e.preventDefault();
        void stopListening();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [disabled, startListening, stopListening]);

  return {
    isListening,
    isSpeaking,
    interimTranscript,
    rmsLevel,
    speechLang,
    setSpeechLang,
    speechRate,
    setSpeechRate,
    micDeniedOrUnsupported,
    setMicDeniedOrUnsupported,
    startListening,
    stopListening,
    speak,
    cancelSpeech
  };
}
