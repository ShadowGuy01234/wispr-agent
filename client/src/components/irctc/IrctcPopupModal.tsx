import React from "react";
import { AlertCircle } from "lucide-react";

interface IrctcPopupModalProps {
  open: boolean;
  highlighted: boolean;
  mockTalkBack: boolean;
  onDismiss: () => void;
  onSpeakMockTalkBack: (msg: string) => void;
}

export const IrctcPopupModal: React.FC<IrctcPopupModalProps> = ({
  open,
  highlighted,
  mockTalkBack,
  onDismiss,
  onSpeakMockTalkBack
}) => {
  if (!open) return null;

  return (
    <div
      className="absolute inset-0 z-20 flex items-center justify-center bg-black/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="IRCTC Alert Modal"
    >
      <div className="w-full max-w-[310px] overflow-hidden rounded-xl bg-white text-slate-900 shadow-2xl">
        <div className="irctc-header-gradient flex items-center gap-2 px-3.5 py-2.5 text-white">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="text-xs font-bold uppercase tracking-wide">Alert</span>
        </div>
        <div className="space-y-2 p-3.5 text-[11px] leading-relaxed text-slate-700">
          <p className="font-semibold text-slate-900">
            Important Notice for Divyangjan Passengers
          </p>
          <p>
            Please keep your Railway Disability Concession Card ID and companion details ready.
            Switching apps mid-form may trigger an IRCTC session reset.
          </p>
        </div>
        <div className="flex justify-end border-t border-slate-200 bg-slate-50 px-3.5 py-2.5">
          <button
            type="button"
            onClick={() => {
              if (mockTalkBack) {
                onSpeakMockTalkBack("Unlabeled button, double tap to activate");
              } else {
                onDismiss();
              }
            }}
            aria-label={mockTalkBack ? "Unlabeled button" : "Dismiss alert OK"}
            className={`rounded-md px-5 py-1.5 text-xs font-bold uppercase text-white transition ${
              highlighted
                ? "saarthi-field-focus bg-saarthi-amber text-slate-950"
                : "bg-irctc-crimson hover:bg-red-700"
            }`}
          >
            OK
          </button>
        </div>
      </div>
    </div>
  );
};
