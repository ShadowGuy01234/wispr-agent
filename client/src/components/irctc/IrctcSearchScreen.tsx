import React from "react";
import { STATION_BY_CODE } from "@shared/railwayData";
import type { BookingSlots } from "@shared/types";
import { ArrowRight, ArrowRightLeft, Calendar, ChevronDown } from "lucide-react";

interface IrctcSearchScreenProps {
  slots: BookingSlots;
  highlightedField: string | null;
  mockTalkBack: boolean;
  onTriggerSearch: () => void;
  onSpeakMockTalkBack: (msg: string) => void;
}

function formatShortDate(isoDate: string | null): string {
  if (!isoDate) return "Wed, 25 Nov";
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return isoDate;
  return new Date(y, m - 1, d).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short"
  });
}

export const IrctcSearchScreen: React.FC<IrctcSearchScreenProps> = ({
  slots,
  highlightedField,
  mockTalkBack,
  onTriggerSearch,
  onSpeakMockTalkBack
}) => {
  const fromStation = slots.from ? STATION_BY_CODE[slots.from] : null;
  const toStation = slots.to ? STATION_BY_CODE[slots.to] : null;
  const focusRing = highlightedField === "searchForm" ? "saarthi-field-focus" : "";

  const quotaLabel =
    slots.quota === "HP"
      ? "DIVYANGJAN"
      : slots.quota === "TQ"
      ? "TATKAL"
      : "GENERAL";

  return (
    <div className="flex flex-1 flex-col overflow-y-auto bg-irctc-canvas text-slate-900">
      <div className={`bg-[#E3E3E3] ${focusRing}`}>
        {/* Row 1: From <-> To */}
        <div className="grid grid-cols-[1fr_auto_1fr] items-center border-b border-slate-300 bg-[#EAEAEA] px-4 py-2.5">
          <div>
            <p className="text-[10px] text-slate-600">From</p>
            <p className="font-mono text-[17px] font-extrabold leading-tight text-slate-950">
              {slots.from ?? "GKP"}
            </p>
            <p className="truncate text-[10px] uppercase text-slate-600">
              {fromStation?.officialName ?? "Select Station"}
            </p>
          </div>
          <div className="px-2 text-slate-700">
            <ArrowRightLeft className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="text-right">
            <p className="text-[10px] text-slate-600">To</p>
            <p className="font-mono text-[17px] font-extrabold leading-tight text-slate-950">
              {slots.to ?? "CNB"}
            </p>
            <p className="truncate text-[10px] uppercase text-slate-600">
              {toStation?.officialName ?? "Select Station"}
            </p>
          </div>
        </div>

        {/* Row 2: Class | Quota */}
        <div className="grid grid-cols-2 border-b border-slate-300 bg-[#EAEAEA] px-4 py-2">
          <div>
            <p className="text-[10px] text-slate-600">Class</p>
            <p className="text-[14px] font-bold text-slate-950">
              {slots.travelClass ?? "All Classes"}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[10px] text-slate-600">Quota</p>
            <p className="text-[14px] font-bold text-slate-950">{quotaLabel}</p>
          </div>
        </div>

        {/* Row 3: Departure Date + Quick Date Chips */}
        <div className="flex items-center gap-1.5 border-b border-slate-300 bg-[#EAEAEA] px-3 py-2">
          <div className="flex-1 rounded border border-irctc-orange bg-[#EAEAEA] px-2 py-1">
            <p className="text-[9px] text-slate-600">Departure Date</p>
            <p className="flex items-center gap-1 text-[11px] font-bold text-slate-900">
              <Calendar className="h-3 w-3 text-irctc-orange" aria-hidden="true" />
              {formatShortDate(slots.date)}
            </p>
          </div>
          <div className="rounded border border-slate-400 px-2 py-1 text-center text-[9.5px]">
            <p className="font-bold text-slate-800">26 Nov</p>
            <p className="text-slate-600">Thursday</p>
          </div>
          <div className="rounded border border-slate-400 px-2 py-1 text-center text-[9.5px]">
            <p className="font-bold text-slate-800">27 Nov</p>
            <p className="text-slate-600">Friday</p>
          </div>
        </div>

        {/* Row 4: Checkboxes */}
        <div className="flex items-center gap-4 border-b border-slate-300 bg-[#EAEAEA] px-3 py-2 text-[10.5px] text-slate-800">
          <label className="flex items-center gap-1.5">
            <input type="checkbox" readOnly className="h-3.5 w-3.5 accent-irctc-coral" />
            <span>Flexible with Date</span>
          </label>
          <label className="flex items-center gap-1.5">
            <input
              type="checkbox"
              checked={slots.concessionActive}
              readOnly
              aria-label="Person With Disability Concession"
              className="h-3.5 w-3.5 accent-irctc-coral"
            />
            <span>Divyangjan Concession</span>
          </label>
        </div>

        {/* Row 5: Concession Dropdown */}
        <div className="flex items-center justify-between border-b border-slate-300 bg-[#EAEAEA] px-3 py-2 text-[11px]">
          <span>
            <span className="text-slate-600">Concession | </span>
            <span className="font-bold text-slate-900">
              {slots.concessionActive ? "Divyangjan (HP)" : "None"}
            </span>
          </span>
          <ChevronDown className="h-4 w-4 text-slate-700" aria-hidden="true" />
        </div>

        {/* Giant Coral-Red SEARCH TRAINS button matching screenshot */}
        <div className="px-4 py-2.5">
          <button
            type="button"
            onClick={() => {
              if (mockTalkBack) {
                onSpeakMockTalkBack("Unlabeled button, double tap to activate");
              } else {
                onTriggerSearch();
              }
            }}
            aria-label={mockTalkBack ? "Unlabeled button" : "Search Trains"}
            className="w-full rounded-md bg-irctc-crimson py-2 text-xs font-extrabold uppercase tracking-wider text-white shadow-sm hover:bg-red-700"
          >
            SEARCH TRAINS
          </button>
        </div>
      </div>

      {/* Recent Searches matching real screenshot */}
      <div className="px-3 py-2">
        <p className="mb-1.5 text-[11px] font-bold text-slate-900">Recent Searches</p>
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-md border border-slate-300 bg-[#E0E0E0] p-2 text-[10px]">
            <div className="flex items-center justify-between font-mono font-bold text-slate-900">
              <span>GKP</span>
              <ArrowRight className="h-3 w-3 text-slate-600" aria-hidden="true" />
              <span>CNB</span>
            </div>
            <p className="mt-0.5 text-[9px] text-slate-600">25 Nov 2026 &bull; 3A</p>
          </div>
          <div className="rounded-md border border-slate-300 bg-[#E0E0E0] p-2 text-[10px]">
            <div className="flex items-center justify-between font-mono font-bold text-slate-900">
              <span>LKO</span>
              <ArrowRight className="h-3 w-3 text-slate-600" aria-hidden="true" />
              <span>LTT</span>
            </div>
            <p className="mt-0.5 text-[9px] text-slate-600">All Classes</p>
          </div>
        </div>
      </div>
    </div>
  );
};
