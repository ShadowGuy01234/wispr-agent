import React from "react";
import { RefreshCw, ShieldCheck } from "lucide-react";
import { formatCaptchaPhonetic } from "../../engine/captcha";

interface IrctcCaptchaScreenProps {
  captchaCode: string;
  highlightedField: string | null;
  onRegenerate: () => void;
  onManualVerify: () => void;
}

export const IrctcCaptchaScreen: React.FC<IrctcCaptchaScreenProps> = ({
  captchaCode,
  highlightedField,
  onRegenerate,
  onManualVerify
}) => {
  const phonetic = formatCaptchaPhonetic(captchaCode);

  return (
    <div className="flex flex-1 flex-col justify-between bg-[#ECECEC] p-3 text-slate-900">
      <div
        className={`rounded-lg border border-slate-300 bg-white p-3.5 shadow-sm ${
          highlightedField === "captcha" ? "saarthi-field-focus" : ""
        }`}
      >
        <div className="flex items-center justify-between">
          <p className="text-xs font-extrabold uppercase tracking-wide text-slate-900">
            Review &amp; Security Captcha
          </p>
          <button
            type="button"
            onClick={onRegenerate}
            aria-label="Refresh CAPTCHA code"
            className="inline-flex items-center gap-1 rounded border border-slate-300 px-2 py-0.5 text-[10px] font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="h-3 w-3" aria-hidden="true" />
            Refresh
          </button>
        </div>

        {/* Distorted IRCTC-style CAPTCHA box */}
        <div
          className="mt-3 flex h-16 items-center justify-center rounded-md border-2 border-slate-700 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 px-4 select-none"
          aria-label={`CAPTCHA code ${captchaCode.split("").join(" ")}`}
        >
          <span className="font-mono text-2xl font-black tracking-[0.4em] text-saarthi-amber line-through decoration-white/30">
            {captchaCode}
          </span>
        </div>

        <div className="mt-3 rounded-md border border-amber-300 bg-amber-50 p-2.5">
          <p className="text-[10px] font-bold uppercase text-amber-900">
            Saarthi Phonetic Read-Aloud
          </p>
          <p className="mt-1 text-xs font-bold text-slate-900">{phonetic}</p>
        </div>

        <p className="mt-2.5 text-[11px] text-slate-600">
          Hold the Talk Pad and speak the 6 characters (e.g. &ldquo;{phonetic.split(",")[0]}
          ...&rdquo;).
        </p>
      </div>

      <button
        type="button"
        onClick={onManualVerify}
        aria-label="Verify CAPTCHA and proceed to UPI payment"
        className="flex w-full items-center justify-center gap-1.5 rounded-md bg-irctc-cta py-2.5 text-xs font-extrabold uppercase tracking-wide text-white shadow hover:bg-red-600"
      >
        <ShieldCheck className="h-4 w-4" aria-hidden="true" />
        PROCEED TO PAY
      </button>
    </div>
  );
};
