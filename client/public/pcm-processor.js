class PcmProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.targetRate = 16000;
    this.chunkSamples = 1600; // 100ms at 16kHz (AssemblyAI requires 50ms-1000ms chunks)
    this.buffer = new Int16Array(this.chunkSamples);
    this.offset = 0;
    this.sumSq = 0;
    this.rmsCount = 0;
    this.resampleCarry = 0;

    this.port.onmessage = (event) => {
      if (event.data && event.data.type === "flush") {
        this.flush();
      }
    };
  }

  flush() {
    if (this.offset === 0) return;
    const out = this.buffer.slice(0, this.offset);
    const rms = this.rmsCount > 0 ? Math.sqrt(this.sumSq / this.rmsCount) : 0;
    this.port.postMessage({ pcm: out.buffer, rms }, [out.buffer]);
    this.offset = 0;
    this.sumSq = 0;
    this.rmsCount = 0;
  }

  pushSample(sampleFloat) {
    const clamped = Math.max(-1, Math.min(1, sampleFloat));
    this.sumSq += clamped * clamped;
    this.rmsCount += 1;
    this.buffer[this.offset++] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;

    if (this.offset >= this.chunkSamples) {
      this.flush();
    }
  }

  process(inputs) {
    const input = inputs[0];
    if (!input || !input[0]) {
      return true;
    }

    const channel = input[0];
    const srcRate = sampleRate || 16000;

    if (srcRate === this.targetRate) {
      for (let i = 0; i < channel.length; i++) {
        this.pushSample(channel[i]);
      }
      return true;
    }

    // Linear resampling from hardware sampleRate (e.g. 48000 / 44100) to 16000 Hz
    const ratio = srcRate / this.targetRate;
    let pos = this.resampleCarry;
    while (pos < channel.length) {
      const idx = Math.floor(pos);
      const frac = pos - idx;
      const s0 = channel[idx];
      const s1 = idx + 1 < channel.length ? channel[idx + 1] : s0;
      this.pushSample(s0 + (s1 - s0) * frac);
      pos += ratio;
    }
    this.resampleCarry = pos - channel.length;

    return true;
  }
}

registerProcessor("pcm-processor", PcmProcessor);
