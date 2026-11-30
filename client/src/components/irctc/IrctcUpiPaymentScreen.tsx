import React, { useState } from "react";
import { calculateDivyangjanFare } from "@shared/fareRules";
import { findMatchingTrainSegments } from "@shared/railwayData";
import type { BookingSlots } from "@shared/types";
import { CheckCircle2, Fingerprint, Lock } from "lucide-react";

interface IrctcUpiPaymentScreenProps {
  slots: BookingSlots;
  onPaymentSuccess: () => void;
  onCancelPayment: () => void;
}

export const IrctcUpiPaymentScreen: React.FC<IrctcUpiPaymentScreenProps> = ({
  slots,
  onPaymentSuccess,
  onCancelPayment
}) => {
  const [scanning, setScanning] = useState(false);

  const segments = findMatchingTrainSegments(slots.from, slots.to, slots.trainNo);
  const segFraction = segments[0]?.segmentFraction ?? 1;
  const fare = calculateDivyangjanFare({
    trainNo: slots.trainNo ?? "15004",
    travelClass: slots.travelClass ?? "3A",
    quota: slots.quota,
    concessionActive: slots.concessionActive,
    hasCompanion: Boolean(slots.companion),
    segmentFraction: segFraction
  });

  const handleFingerprintPay = () => {
    if (scanning) return;
    setScanning(true);
    window.setTimeout(() => {
      onPaymentSuccess();
    }, 1200);
  };

  return (
    <div className="flex flex-1 flex-col justify-between bg-[#090D14] p-5 text-white">
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              IRCTC Rail Connect UPI
            </p>
            <p className="text-lg font-extrabold text-white">Biometric UPI Checkout</p>
          </div>
          <Lock className="h-5 w-5 text-emerald-400" aria-hidden="true" />
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#121822] p-4">
          <p className="text-xs text-slate-400">Total Payable</p>
          <p className="mt-1 font-mono text-4xl font-black text-white">
            &#8377;{fare.totalPayable}
          </p>
          {fare.concessionApplied && (
            <div className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-emerald-700/60 bg-emerald-950 px-3 py-1 text-xs font-bold text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              {fare.discountPercent}% Divyangjan Concession Applied (-&#8377;{fare.discountAmount})
            </div>
          )}
          <div className="mt-3 space-y-1 border-t border-slate-800 pt-3 text-xs text-slate-300">
            <p>
              Train:{" "}
              <span className="font-semibold text-white">
                {slots.trainNo} {slots.trainName}
              </span>
            </p>
            <p>
              Route:{" "}
              <span className="font-mono font-semibold text-white">
                {slots.from} &rarr; {slots.to}
              </span>{" "}
              ({slots.travelClass})
            </p>
            <p>
              Passengers: <span className="font-semibold text-white">{fare.passengerCount}</span>
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3 text-xs text-slate-300">
          Simulated banking overlay: No real payment or card data is collected. Saarthi mic
          and speech remain muted until payment completes.
        </div>
      </div>

      <div className="space-y-3">
        <button
          type="button"
          onClick={handleFingerprintPay}
          disabled={scanning}
          aria-label={`Pay rupees ${fare.totalPayable} with Fingerprint`}
          className="flex min-h-[88px] w-full flex-col items-center justify-center gap-1.5 rounded-2xl bg-emerald-500 px-4 py-4 text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 active:scale-[0.99] disabled:opacity-80"
        >
          <Fingerprint
            className={`h-9 w-9 ${scanning ? "animate-pulse" : ""}`}
            aria-hidden="true"
          />
          <span className="text-lg font-extrabold">
            {scanning ? "Verifying Biometric..." : "Pay with Fingerprint"}
          </span>
        </button>

        <button
          type="button"
          onClick={onCancelPayment}
          disabled={scanning}
          aria-label="Cancel payment and go back"
          className="w-full rounded-xl border border-slate-700 py-2.5 text-xs font-semibold text-slate-300 hover:bg-slate-900"
        >
          Cancel &amp; Go Back
        </button>
      </div>
    </div>
  );
};
