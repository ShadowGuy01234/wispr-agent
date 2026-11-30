import React, { useState } from "react";
import { calculateDivyangjanFare, maskDisabilityId } from "@shared/fareRules";
import { STATION_BY_CODE, findMatchingTrainSegments } from "@shared/railwayData";
import type { BookingSlots, LocalPassengerVault } from "@shared/types";
import { CheckCircle2, Eye, EyeOff, Heart, Lock, ShieldCheck } from "lucide-react";

interface IrctcPassengerScreenProps {
  slots: BookingSlots;
  vault: LocalPassengerVault;
  highlightedField: string | null;
  onContinueToCaptcha: () => void;
}

export const IrctcPassengerScreen: React.FC<IrctcPassengerScreenProps> = ({
  slots,
  vault,
  highlightedField,
  onContinueToCaptcha
}) => {
  const [revealId, setRevealId] = useState(false);

  const { masked } = maskDisabilityId(vault.railwayDisabilityId);
  const segments = findMatchingTrainSegments(slots.from, slots.to, slots.trainNo);
  const seg = segments[0];
  const segFraction = seg?.segmentFraction ?? 1;

  const fare = calculateDivyangjanFare({
    trainNo: slots.trainNo ?? "15004",
    travelClass: slots.travelClass ?? "3A",
    quota: slots.quota,
    concessionActive: slots.concessionActive,
    hasCompanion: Boolean(slots.companion),
    segmentFraction: segFraction
  });

  const fromName = slots.from ? STATION_BY_CODE[slots.from]?.officialName ?? slots.from : "GKP";
  const toName = slots.to ? STATION_BY_CODE[slots.to]?.officialName ?? slots.to : "CNB";

  const companionObj = slots.companion
    ? vault.companions.find(
        (c) => c.name.toLowerCase() === slots.companion?.toLowerCase()
      ) ?? {
        name: slots.companion,
        age: 21,
        gender: "M" as const,
        idRefLabel: "Saved Companion ID [Redacted - On-Device Only]"
      }
    : null;

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-[#ECECEC] text-slate-900">
      <div className="flex-1 space-y-2 overflow-y-auto pb-2">
        {/* Train Journey Summary Header matching IRCTC screenshot 7 */}
        <div className="bg-white px-3 py-2.5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-[12px] font-extrabold uppercase text-slate-950">
              {slots.trainName ?? "CHAURI CHAURA EXP"} ({slots.trainNo ?? "15004"})
            </p>
            <Heart className="h-3.5 w-3.5 fill-slate-400 text-slate-400" aria-hidden="true" />
          </div>

          <div className="mt-1.5 flex items-center justify-between text-[11px]">
            <div>
              <p className="font-mono font-extrabold text-slate-950">
                {seg?.fromStop.departure ?? "23:15"}
              </p>
              <p className="text-[9.5px] uppercase text-slate-600">
                {fromName} ({slots.from ?? "GKP"})
              </p>
            </div>
            <span className="text-[9.5px] text-slate-500">
              &mdash; {seg?.train.durationSummary ?? "12h 15m"} &mdash;
            </span>
            <div className="text-right">
              <p className="font-mono font-extrabold text-slate-950">
                {seg?.toStop.arrival ?? "11:30"}
              </p>
              <p className="text-[9.5px] uppercase text-slate-600">
                {toName} ({slots.to ?? "CNB"})
              </p>
            </div>
          </div>

          <div className="mt-2 rounded bg-[#E0E0E0] py-1 text-center text-[10px] font-semibold text-slate-800">
            Class {slots.travelClass ?? "3A"} |{" "}
            {slots.quota === "HP" ? "Divyangjan (HP)" : "General (GN)"}
          </div>
        </div>

        {/* Boarding Station Row */}
        <div className="flex items-center justify-between bg-white px-3 py-2 text-[11px] shadow-sm">
          <span className="font-bold text-slate-900">Boarding Station</span>
          <span className="text-[10px] font-semibold text-slate-500">
            {fromName.toUpperCase()} - {slots.from ?? "GKP"}
          </span>
          <span className="font-semibold text-irctc-link">Change</span>
        </div>

        {/* Select Passenger + On-Device Vault Autofill Card */}
        <div
          className={`bg-white px-3 py-2.5 shadow-sm ${
            highlightedField === "passengerVault" ? "saarthi-field-focus" : ""
          }`}
        >
          <div className="flex items-center justify-between">
            <p className="text-[12px] font-extrabold text-slate-950">Select Passenger</p>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[9.5px] font-bold text-emerald-800">
              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
              Filled locally from on-device vault
            </span>
          </div>

          {/* Primary Divyangjan Passenger */}
          <div className="mt-2 rounded-md border border-slate-200 bg-slate-50 p-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                <span className="text-[11px] font-bold text-slate-900">
                  {vault.passengerName}
                </span>
                <span className="text-[10px] text-slate-600">
                  ({vault.age} yrs, {vault.gender === "M" ? "Male" : "Female"})
                </span>
              </div>
              <span className="text-[9.5px] font-bold text-emerald-700">
                {fare.discountPercent}% CONC
              </span>
            </div>

            <div className="mt-1.5 flex items-center justify-between rounded border border-slate-200 bg-white px-2 py-1">
              <div>
                <p className="flex items-center gap-1 text-[8.5px] font-bold uppercase text-slate-500">
                  <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                  Railway Disability Card ID
                </p>
                <p className="font-mono text-[11px] font-bold tracking-wider text-slate-900">
                  {revealId ? vault.railwayDisabilityId : masked}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRevealId((prev) => !prev)}
                aria-label={revealId ? "Hide full disability ID" : "Reveal full disability ID"}
                className="rounded p-1 text-slate-600 hover:bg-slate-100"
              >
                {revealId ? (
                  <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {/* Companion Passenger */}
          {companionObj && (
            <div className="mt-1.5 rounded-md border border-slate-200 bg-slate-50 p-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                  <span className="text-[11px] font-bold text-slate-900">
                    {companionObj.name} (Escort)
                  </span>
                  <span className="text-[10px] text-slate-600">
                    ({companionObj.age} yrs, {companionObj.gender === "M" ? "Male" : "Female"})
                  </span>
                </div>
                <span className="text-[9.5px] font-bold text-emerald-700">
                  {fare.discountPercent}% CONC
                </span>
              </div>
              <p className="mt-0.5 text-[9.5px] text-slate-500">{companionObj.idRefLabel}</p>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Sticky Split Bar matching screenshot 8 */}
      <div className="grid shrink-0 grid-cols-[42%_58%] text-xs font-extrabold">
        <div className="flex items-center justify-between bg-black px-3 py-2.5 text-white">
          <span className="font-mono text-sm">&#8377; {fare.totalPayable}</span>
          <span className="text-[9.5px] font-normal text-emerald-300">
            -{fare.discountPercent}% Off
          </span>
        </div>
        <button
          type="button"
          onClick={onContinueToCaptcha}
          aria-label="Review Journey Details and go to CAPTCHA"
          className="bg-irctc-cta py-2.5 text-center text-[11px] font-extrabold uppercase tracking-wide text-white hover:bg-red-600"
        >
          REVIEW JOURNEY DETAILS
        </button>
      </div>
    </div>
  );
};
