import React from "react";
import { calculateDivyangjanFare, getSegmentBaseFare } from "@shared/fareRules";
import { STATION_BY_CODE, findMatchingTrainSegments } from "@shared/railwayData";
import type { BookingSlots, IrctcScreen, TravelClass } from "@shared/types";
import {
  Calendar,
  CheckCircle2,
  Filter,
  Heart,
  RefreshCw,
  Route,
  Search
} from "lucide-react";

interface IrctcTrainListScreenProps {
  slots: BookingSlots;
  currentScreen: IrctcScreen;
  hpSeatsAvailable: number;
  highlightedField: string | null;
  onQuotaDecision: (accept: boolean) => void;
  onSelectTrainClass: (trainNo: string, trainName: string, cls: TravelClass) => void;
  onProceedPassenger?: () => void;
}

export const IrctcTrainListScreen: React.FC<IrctcTrainListScreenProps> = ({
  slots,
  currentScreen,
  hpSeatsAvailable,
  highlightedField,
  onQuotaDecision,
  onSelectTrainClass,
  onProceedPassenger
}) => {
  const segments = findMatchingTrainSegments(slots.from, slots.to, slots.trainNo);
  const selectedSeg = segments.find((s) => s.train.trainNo === slots.trainNo) ?? segments[0];

  const selectedFare =
    selectedSeg && slots.travelClass
      ? calculateDivyangjanFare({
          trainNo: selectedSeg.train.trainNo,
          travelClass: slots.travelClass,
          quota: slots.quota,
          concessionActive: slots.concessionActive,
          hasCompanion: Boolean(slots.companion),
          segmentFraction: selectedSeg.segmentFraction
        }).totalPayable
      : null;

  const quotaPill =
    slots.quota === "HP" ? "Divyangjan" : slots.quota === "TQ" ? "Tatkal" : "General";

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-[#ECECEC] text-slate-900">
      {/* Toolbar matching IRCTC screenshot 4/5/6 */}
      <div className="flex shrink-0 items-center justify-between gap-1 border-b border-slate-300 bg-white px-2.5 py-1.5 text-[10.5px] font-semibold text-slate-800">
        <span className="rounded-md border border-slate-300 px-2 py-0.5">Sort By</span>
        <span className="rounded-md border border-slate-300 px-2 py-0.5">{quotaPill}</span>
        <span className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2 py-0.5">
          <Search className="h-3 w-3 text-slate-500" aria-hidden="true" />
          Trains ({segments.length})
        </span>
        <div className="flex items-center gap-1.5 text-slate-700">
          <Calendar className="h-4 w-4" aria-hidden="true" />
          <Filter className="h-4 w-4" aria-hidden="true" />
        </div>
      </div>

      {/* Scrollable train cards */}
      <div className="flex-1 space-y-2 overflow-y-auto pb-2">
        {currentScreen === "QUOTA_FALLBACK" && (
          <div
            className={`mx-2 mt-2 rounded-lg border-2 border-amber-500 bg-amber-50 p-2.5 shadow ${
              highlightedField === "quotaFallback" ? "saarthi-field-focus" : ""
            }`}
          >
            <p className="text-xs font-bold text-slate-900">
              Divyangjan (HP) Seats Full — Switch to General (GN)?
            </p>
            <div className="mt-1 inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
              Concession Active: 75% Off Base Fare
            </div>
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                onClick={() => onQuotaDecision(true)}
                aria-label="Confirm switch to General quota with 75 percent concession"
                className="flex-1 rounded bg-emerald-700 py-1.5 text-xs font-bold text-white"
              >
                Haan (Yes, Use GN)
              </button>
              <button
                type="button"
                onClick={() => onQuotaDecision(false)}
                aria-label="Decline quota switch"
                className="flex-1 rounded border border-slate-300 bg-white py-1.5 text-xs font-bold text-slate-700"
              >
                Nahi (No)
              </button>
            </div>
          </div>
        )}

        {segments.length === 0 ? (
          <div className="m-3 rounded-lg bg-white p-4 text-center text-xs text-slate-500">
            No trains matched for {slots.from} &rarr; {slots.to}.
          </div>
        ) : (
          segments.map((seg) => {
            const isSelectedTrain = seg.train.trainNo === slots.trainNo;
            const fromName =
              STATION_BY_CODE[seg.fromStop.stationCode]?.officialName ??
              seg.fromStop.stationCode;
            const toName =
              STATION_BY_CODE[seg.toStop.stationCode]?.officialName ??
              seg.toStop.stationCode;

            return (
              <div key={seg.train.trainNo} className="bg-white px-3 py-2.5 shadow-sm">
                {/* Train Title Row */}
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-[12px] font-extrabold uppercase tracking-tight text-slate-950">
                    {seg.train.trainName} ({seg.train.trainNo})
                  </p>
                  <div className="flex items-center gap-1.5 text-slate-400">
                    {isSelectedTrain && (
                      <Heart className="h-3.5 w-3.5 fill-slate-400 text-slate-400" aria-hidden="true" />
                    )}
                    <Route className="h-3.5 w-3.5 text-slate-600" aria-hidden="true" />
                  </div>
                </div>

                {/* Departure — Duration — Arrival */}
                <div className="mt-1.5 flex items-center justify-between text-[11px]">
                  <div>
                    <p className="font-mono text-[13px] font-extrabold text-slate-950">
                      {seg.fromStop.departure ?? seg.fromStop.arrival}
                    </p>
                    <p className="text-[9.5px] text-slate-600">{fromName}</p>
                  </div>

                  <div className="flex flex-col items-center text-[9px] text-slate-500">
                    <span>&mdash; {seg.train.durationSummary ?? "12h 15m"} &mdash;</span>
                    <span className="mt-0.5 tracking-[0.18em] font-semibold text-slate-700">
                      M T W T F S S
                    </span>
                  </div>

                  <div className="text-right">
                    <p className="font-mono text-[13px] font-extrabold text-slate-950">
                      {seg.toStop.arrival ?? seg.toStop.departure}
                    </p>
                    <p className="text-[9.5px] text-slate-600">{toName}</p>
                  </div>
                </div>

                {/* Class Selector Cards matching IRCTC screenshot 6 */}
                <div className="mt-2 flex gap-1.5 overflow-x-auto pb-0.5">
                  {seg.train.classes.map((cls) => {
                    const selectedCls = isSelectedTrain && slots.travelClass === cls;
                    const fieldId = `train-${seg.train.trainNo}-${cls}`;
                    const isHighlighted = highlightedField === fieldId;
                    const basePrice = getSegmentBaseFare(seg.train, cls, seg.segmentFraction);
                    const isAvail = !(slots.quota === "HP" && hpSeatsAvailable <= 0);

                    return (
                      <button
                        key={cls}
                        type="button"
                        onClick={() =>
                          onSelectTrainClass(seg.train.trainNo, seg.train.trainName, cls)
                        }
                        aria-label={`Select ${seg.train.trainName} class ${cls}`}
                        className={`min-w-[82px] rounded-md border px-2 py-1 text-left transition ${
                          isHighlighted
                            ? "saarthi-field-focus border-saarthi-amber bg-irctc-selected"
                            : selectedCls
                            ? "border-irctc-coral bg-irctc-selected"
                            : "border-slate-300 bg-white hover:bg-slate-50"
                        }`}
                      >
                        <div className="flex items-center justify-between text-[11px] font-extrabold text-slate-900">
                          <span>{cls}</span>
                          <span>&#8377;{basePrice}</span>
                        </div>
                        <p
                          className={`mt-0.5 text-[9.5px] font-bold ${
                            !seg.train.divyangjanEligible && slots.concessionActive
                              ? "text-rose-600"
                              : isAvail
                              ? "text-emerald-700"
                              : "text-rose-600"
                          }`}
                        >
                          {!seg.train.divyangjanEligible && slots.concessionActive
                            ? "NO CONC"
                            : isAvail
                            ? `AVL ${Math.max(1, hpSeatsAvailable)}`
                            : "NOT AVAIL"}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {isSelectedTrain && (
                  <div className="mt-1.5 flex items-center justify-between text-[9.5px] font-semibold">
                    <span className="text-irctc-link">Other Dates</span>
                    <span className="inline-flex items-center gap-1 text-irctc-link">
                      Refresh Availability
                      <RefreshCw className="h-2.5 w-2.5" aria-hidden="true" />
                    </span>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Bottom Sticky Split Bar matching screenshot 5 & 6 */}
      {selectedFare !== null && (
        <div className="grid shrink-0 grid-cols-2 text-xs font-extrabold">
          <div className="flex items-center gap-2 bg-black px-3 py-2.5 text-white">
            <span className="font-mono text-sm">&#8377; {selectedFare}</span>
            <span className="text-[10px] font-medium text-slate-300">
              {slots.concessionActive ? "75% HP Fare" : "Fare Breakup"}
            </span>
          </div>
          <button
            type="button"
            onClick={onProceedPassenger}
            aria-label="Proceed to Passenger Details"
            className="bg-irctc-cta py-2.5 text-center text-[11px] font-extrabold uppercase tracking-wide text-white hover:bg-red-600"
          >
            PASSENGERS DETAILS
          </button>
        </div>
      )}
    </div>
  );
};
