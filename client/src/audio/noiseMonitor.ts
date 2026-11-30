export interface NoiseMonitorHandle {
  getPeakRms: () => number;
  isAmbientNoiseHigh: () => boolean;
  stop: () => void;
}

export function startNoiseMonitor(
  stream: MediaStream,
  onRmsUpdate?: (rms: number) => void
): NoiseMonitorHandle {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

  if (!AudioCtx) {
    return {
      getPeakRms: () => 0,
      isAmbientNoiseHigh: () => false,
      stop: () => undefined
    };
  }

  const ctx = new AudioCtx();
  const source = ctx.createMediaStreamSource(stream);
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 512;
  source.connect(analyser);

  const data = new Float32Array(analyser.fftSize);
  let rafId = 0;
  let running = true;
  let peakRms = 0;
  let highNoiseFrames = 0;
  let totalFrames = 0;

  const sample = () => {
    if (!running) return;
    analyser.getFloatTimeDomainData(data);
    let sumSq = 0;
    for (let i = 0; i < data.length; i++) {
      sumSq += data[i] * data[i];
    }
    const rms = Math.sqrt(sumSq / data.length);
    if (rms > peakRms) peakRms = rms;
    totalFrames += 1;
    if (rms > 0.12) highNoiseFrames += 1;
    onRmsUpdate?.(rms);
    rafId = requestAnimationFrame(sample);
  };

  rafId = requestAnimationFrame(sample);

  return {
    getPeakRms: () => peakRms,
    isAmbientNoiseHigh: () =>
      totalFrames > 0 && (highNoiseFrames / totalFrames > 0.35 || peakRms > 0.18),
    stop: () => {
      running = false;
      cancelAnimationFrame(rafId);
      source.disconnect();
      analyser.disconnect();
      ctx.close().catch(() => undefined);
    }
  };
}
