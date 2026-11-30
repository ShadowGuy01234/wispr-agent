import React, { useState } from "react";
import type { BookingSlots } from "@shared/types";
import { Globe, Keyboard, Mic, Send, Volume2 } from "lucide-react";
import type { SpeechLang } from "../hooks/useVoice";

interface SaarthiOverlayProps {
  visible: boolean;
  slots: BookingSlots;
  captionText: string;
  interimTranscript: string;
  isListening: boolean;
  isSpeaking: boolean;
  rmsLevel: number;
  speechLang: SpeechLang;
  speechRate: number;
  showTypedFallback: boolean;
  disambiguationOptions?: string[];
  statusBanner: string | null;
  onToggleLang: () => void;
  onStartListening: () => void;
  onStopListening: () => void;
  onSubmitText: (text: string) => void;
  onToggleTypedFallback: () => void;
}

export const SaarthiOverlay: React.FC<SaarthiOverlayProps> = ({
  visible,
  slots,
  captionText,
  interimTranscript,
  isListening,
  isSpeaking,
  rmsLevel,
  speechLang,
  speechRate,
  showTypedFallback,
  disambiguationOptions,
  statusBanner,
  onToggleLang,
  onStartListening,
  onStopListening,
  onSubmitText,
  onToggleTypedFallback
}) => {
  const [typedInput, setTypedInput] = useState("");

  if (!visible) {
    return null;
  }

  const handleTypedSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = typedInput.trim();
    if (!cleaned) return;
    setTypedInput("");
    onSubmitText(cleaned);
  };

  const rmsPercent = Math.min(100, Math.round(rmsLevel * 450));

  return (
    <section
      aria-label="Saarthi Accessible Voice Assistant"
      className="flex h-[40%] shrink-0 flex-col justify-between border-t-2 border-saarthi-amber bg-saarthi-surface px-3.5 py-2.5 text-white transition-transform duration-300"
    >
      {/* Top Strip: High-Contrast Trip Summary Chips (>= 18px) */}
      <div className="flex items-center justify-between gap-2">
        <div
          className="flex flex-1 flex-wrap items-center gap-1.5 overflow-hidden"
          aria-label="Current booking summary"
        >
          {slots.from && slots.to ? (
            <span className="rounded-md bg-saarthi-card px-2 py-0.5 font-mono text-[18px] font-bold leading-tight text-saarthi-amber">
              {slots.from}&rarr;{slots.to}
            </span>
          ) : (
            <span className="rounded-md bg-saarthi-card px-2 py-0.5 text-[18px] font-bold leading-tight text-slate-100">
              Saarthi Ready
            </span>
          )}
          {slots.date && (
            <span className="rounded-md bg-saarthi-card px-2 py-0.5 font-mono text-[18px] font-semibold leading-tight text-white">
              {slots.date.slice(5)}
            </span>
          )}
          {slots.travelClass && (
            <span className="rounded-md bg-saarthi-card px-2 py-0.5 font-mono text-[18px] font-bold leading-tight text-emerald-300">
              {slots.travelClass}
            </span>
          )}
          <span className="rounded-md bg-saarthi-amber/15 px-2 py-0.5 font-mono text-[18px] font-bold leading-tight text-saarthi-amber">
            {slots.quota}
          </span>
          {slots.companion && (
            <span className="rounded-md bg-saarthi-card px-2 py-0.5 text-[18px] font-semibold leading-tight text-sky-300">
              +{slots.companion}
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={onToggleLang}
            aria-label={`Switch speech recognition language. Current is ${speechLang}`}
            className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-saarthi-card px-2 py-1 text-[11px] font-bold text-slate-100 hover:border-saarthi-amber"
          >
            <Globe className="h-3.5 w-3.5 text-saarthi-amber" aria-hidden="true" />
            {speechLang === "en-IN" ? "EN-IN" : "HI-IN"}
          </button>
          <button
            type="button"
            onClick={onToggleTypedFallback}
            aria-label={showTypedFallback ? "Hide typed input" : "Open typed fallback input"}
            className="rounded-md border border-slate-700 bg-saarthi-card p-1.5 text-slate-100 hover:border-saarthi-amber"
          >
            <Keyboard className="h-3.5 w-3.5 text-saarthi-amber" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Subtle status or speech speed notice */}
      {(statusBanner || speechRate < 1) && (
        <div className="flex items-center justify-between text-[11px] font-semibold text-saarthi-amber">
          <span className="truncate">{statusBanner ?? ""}</span>
          {speechRate < 1 && <span className="shrink-0">Slow Voice (0.78x)</span>}
        </div>
      )}

      {/* Dedicated Live Caption Stage (>= 24px bold high-contrast text) */}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="my-1 flex-1 overflow-y-auto rounded-xl border border-slate-700/80 bg-[#060A13] px-3 py-2"
      >
        {isListening && interimTranscript ? (
          <p className="text-[24px] font-bold leading-snug text-saarthi-amber">
            &ldquo;{interimTranscript}&rdquo;
          </p>
        ) : (
          <p className="text-[24px] font-bold leading-snug text-white">
            {captionText}
          </p>
        )}

        {disambiguationOptions && disambiguationOptions.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {disambiguationOptions.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => onSubmitText(opt)}
                aria-label={`Choose ${opt}`}
                className="rounded-lg bg-saarthi-amber px-2.5 py-1 text-xs font-extrabold text-slate-950"
              >
                {opt}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Typed Fallback Drawer */}
      {showTypedFallback && (
        <form onSubmit={handleTypedSubmit} className="mb-1.5 flex gap-1.5">
          <input
            type="text"
            value={typedInput}
            onChange={(e) => setTypedInput(e.target.value)}
            placeholder="Type Hinglish or English here..."
            aria-label="Typed fallback booking command"
            className="flex-1 rounded-lg border border-slate-600 bg-slate-900 px-2.5 py-1.5 text-sm text-white placeholder-slate-400"
          />
          <button
            type="submit"
            aria-label="Send typed command"
            className="inline-flex items-center gap-1 rounded-lg bg-saarthi-amber px-3 py-1.5 text-xs font-extrabold text-slate-950"
          >
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
            Send
          </button>
        </form>
      )}

      {/* Tactile Hold-to-Talk Surface (min-height 110px, touch-action: none) */}
      <button
        type="button"
        data-talkpad="true"
        onPointerDown={(e) => {
          e.preventDefault();
          (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
          onStartListening();
        }}
        onPointerUp={(e) => {
          e.preventDefault();
          onStopListening();
        }}
        onPointerCancel={() => {
          if (isListening) onStopListening();
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            if (isListening) onStopListening();
            else onStartListening();
          }
        }}
        aria-label={
          isListening
            ? "Listening. Release to send voice command."
            : "Hold to talk to Saarthi, or hold Spacebar"
        }
        aria-pressed={isListening}
        className={`relative flex min-h-[110px] w-full touch-none select-none flex-col items-center justify-center gap-1.5 rounded-2xl border-2 transition ${
          isListening
            ? "saarthi-mic-pulse border-amber-200 bg-saarthi-amber text-slate-950"
            : "border-saarthi-amber/90 bg-saarthi-card text-white hover:bg-[#1B2A42]"
        }`}
      >
        <div className="flex items-center gap-2.5">
          {isListening ? (
            <Mic className="h-7 w-7 animate-bounce" aria-hidden="true" />
          ) : isSpeaking ? (
            <Volume2 className="h-7 w-7 text-saarthi-amber" aria-hidden="true" />
          ) : (
            <Mic className="h-7 w-7 text-saarthi-amber" aria-hidden="true" />
          )}
          <span className="text-xl font-extrabold tracking-tight">
            {isListening ? "Listening... Release to send" : "Hold to Talk (Spacebar)"}
          </span>
        </div>

        {/* Live RMS ambient noise meter bar */}
        <div className="flex w-4/5 items-center gap-2">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-700/80">
            <div
              className={`h-full transition-all duration-75 ${
                isListening ? "bg-slate-950" : "bg-saarthi-amber"
              }`}
              style={{ width: `${isListening ? Math.max(12, rmsPercent) : 0}%` }}
            />
          </div>
          <span
            className={`font-mono text-[10px] font-bold uppercase tracking-wider ${
              isListening ? "text-slate-900" : "text-slate-300"
            }`}
          >
            {isListening ? "Mic Live" : isSpeaking ? "Tap to Barge-In" : "Press & Hold"}
          </span>
        </div>
      </button>
    </section>
  );
};
