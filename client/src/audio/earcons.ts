export type EarconName = "micOpen" | "micClose" | "stepTick" | "success" | "error";

let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedCtx) {
    sharedCtx = new AudioCtx();
  }
  if (sharedCtx.state === "suspended") {
    sharedCtx.resume().catch(() => undefined);
  }
  return sharedCtx;
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  durationSec: number,
  type: OscillatorType = "sine",
  peakGain = 0.08
) {
  const start = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(peakGain, start + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(start);
  osc.stop(start + durationSec + 0.01);
}

export function playEarcon(name: EarconName): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  switch (name) {
    case "micOpen":
      playTone(ctx, 440, 0, 0.045, "sine", 0.08);
      playTone(ctx, 660, 0.045, 0.055, "sine", 0.08);
      navigator.vibrate?.(40);
      break;
    case "micClose":
      playTone(ctx, 520, 0, 0.04, "sine", 0.06);
      playTone(ctx, 380, 0.04, 0.05, "sine", 0.06);
      break;
    case "stepTick":
      playTone(ctx, 800, 0, 0.025, "triangle", 0.035);
      break;
    case "success":
      playTone(ctx, 523.25, 0, 0.08, "sine", 0.08);
      playTone(ctx, 659.25, 0.07, 0.08, "sine", 0.08);
      playTone(ctx, 783.99, 0.14, 0.12, "sine", 0.09);
      navigator.vibrate?.([60, 50, 100]);
      break;
    case "error":
      playTone(ctx, 220, 0, 0.09, "sawtooth", 0.05);
      playTone(ctx, 220, 0.12, 0.09, "sawtooth", 0.05);
      navigator.vibrate?.([80, 60, 80]);
      break;
  }
}
