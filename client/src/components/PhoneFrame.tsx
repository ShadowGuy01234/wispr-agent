import React from "react";
import { EyeOff, ShieldAlert, Volume2 } from "lucide-react";

interface PhoneFrameProps {
  blindfoldMode: boolean;
  isPaymentScreen: boolean;
  mockTalkBack: boolean;
  children: React.ReactNode;
}

export const PhoneFrame: React.FC<PhoneFrameProps> = ({
  blindfoldMode,
  isPaymentScreen,
  mockTalkBack,
  children
}) => {
  return (
    <div className="relative mx-auto flex h-[820px] max-h-[calc(100vh-5rem)] w-full max-w-[390px] flex-col overflow-hidden rounded-[38px] border-[6px] border-[#26303D] bg-[#0B0F15] shadow-[0_28px_80px_-16px_rgba(0,0,0,0.85)] ring-1 ring-white/10">
      {/* Android Status Bar matching real IRCTC header tint when active */}
      <div
        className={`flex h-7 shrink-0 items-center justify-between px-5 text-[11px] font-semibold text-white ${
          isPaymentScreen ? "bg-slate-950" : "irctc-header-gradient"
        }`}
      >
        <div className="flex items-center gap-1.5">
          <span>8:59</span>
          {mockTalkBack && (
            <span className="rounded bg-black/30 px-1.5 py-0.2 text-[9px] font-bold tracking-wide text-amber-200">
              TALKBACK
            </span>
          )}
        </div>

        {/* Subtle punch-hole camera */}
        <div className="h-3 w-3 rounded-full bg-black/80 ring-1 ring-white/10" aria-hidden="true" />

        <div className="flex items-center gap-1.5 text-[10px]">
          <span className="font-bold opacity-90">5G</span>
          <div className="flex items-end gap-[1.5px]" aria-hidden="true">
            <span className="h-1.5 w-[2px] rounded-sm bg-white" />
            <span className="h-2 w-[2px] rounded-sm bg-white" />
            <span className="h-2.5 w-[2px] rounded-sm bg-white" />
            <span className="h-3 w-[2px] rounded-sm bg-white/60" />
          </div>
          <span className="rounded-full border border-white/70 px-1.5 py-0.2 text-[9px] font-bold">
            41%
          </span>
        </div>
      </div>

      {/* Banking Security Banner on PAYMENT screen */}
      {isPaymentScreen && (
        <div
          role="status"
          aria-live="polite"
          className="flex shrink-0 items-center justify-center gap-2 border-b border-emerald-700/60 bg-emerald-950 px-3 py-1.5 text-xs font-semibold text-emerald-200"
        >
          <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
          <span>Saarthi paused for banking security (mic &amp; speech off)</span>
        </div>
      )}

      {/* Main Phone Viewport */}
      <div className="relative flex flex-1 flex-col overflow-hidden bg-irctc-canvas">
        {children}

        {/* Blindfold Mode Veil covering upper 60% IRCTC UI */}
        {blindfoldMode && !isPaymentScreen && (
          <div
            className="pointer-events-auto absolute inset-x-0 top-0 z-30 flex h-[60%] flex-col items-center justify-center bg-[#0B1220]/95 p-6 text-center backdrop-blur-md"
            aria-label="Blindfold mode active. Mock IRCTC screen hidden for eyes-free audio testing."
          >
            <EyeOff className="mb-3 h-10 w-10 text-saarthi-amber" aria-hidden="true" />
            <p className="text-lg font-bold text-white">Blindfold Mode Active</p>
            <p className="mt-2 text-sm text-slate-300">
              IRCTC screen is veiled so you can complete the entire booking by ear,
              earcons, and the Hold-to-Talk pad below.
            </p>
            <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-900 px-3 py-1 text-xs text-saarthi-amber">
              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Hold Spacebar or Talk Pad to speak</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
