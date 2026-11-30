import React from "react";
import type { ConfirmedTicket } from "@shared/types";
import { CheckCircle2, TrainFront } from "lucide-react";

interface IrctcTicketScreenProps {
  ticket: ConfirmedTicket;
  onStartOver: () => void;
}

export const IrctcTicketScreen: React.FC<IrctcTicketScreenProps> = ({
  ticket,
  onStartOver
}) => {
  return (
    <div className="flex flex-1 flex-col gap-2 overflow-y-auto bg-[#ECECEC] p-2.5 text-slate-900">
      <div className="flex items-center justify-between rounded-lg bg-emerald-700 px-3 py-2 text-white shadow">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="h-5 w-5 text-emerald-200" aria-hidden="true" />
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wide">
              E-Ticket Confirmed
            </p>
            <p className="font-mono text-sm font-black tracking-wider">PNR: {ticket.pnr}</p>
          </div>
        </div>
        <span className="rounded bg-white/20 px-2 py-0.5 text-[10px] font-bold">CNF</span>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white p-2.5 shadow-sm">
        <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase text-slate-900">
          <TrainFront className="h-4 w-4 text-irctc-coral" aria-hidden="true" />
          <span>
            {ticket.trainNo} &bull; {ticket.trainName}
          </span>
        </div>
        <div className="mt-1.5 flex items-center justify-between text-xs">
          <div>
            <p className="font-mono font-bold text-slate-950">{ticket.fromCode}</p>
            <p className="text-[10px] text-slate-500">{ticket.departureTime}</p>
          </div>
          <div className="text-center text-[10px] text-slate-500">
            <p>{ticket.date}</p>
            <p className="font-bold text-irctc-coral">
              {ticket.travelClass} &bull; {ticket.quota}
            </p>
          </div>
          <div className="text-right">
            <p className="font-mono font-bold text-slate-950">{ticket.toCode}</p>
            <p className="text-[10px] text-slate-500">{ticket.arrivalTime}</p>
          </div>
        </div>
      </div>

      {/* Passengers & Berths */}
      <div className="rounded-lg border border-slate-200 bg-white p-2.5 shadow-sm">
        <p className="text-[10px] font-bold uppercase text-slate-500">
          Confirmed Divyangjan Berth Allocation
        </p>
        <div className="mt-1.5 space-y-1.5">
          {ticket.passengers.map((p, idx) => (
            <div
              key={p.name + idx}
              className="flex items-center justify-between rounded bg-slate-50 px-2 py-1 text-xs"
            >
              <div>
                <p className="font-bold text-slate-900">{p.name}</p>
                <p className="text-[10px] text-slate-500">{p.role}</p>
              </div>
              <span className="rounded bg-emerald-100 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-800">
                {p.coach} / {p.berthNo} ({p.berthType})
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Fare Breakdown */}
      <div className="rounded-lg border border-slate-200 bg-white p-2.5 text-[11px] shadow-sm">
        <div className="flex justify-between text-slate-600">
          <span>Base Fare</span>
          <span>&#8377;{ticket.fare.totalBaseFare}</span>
        </div>
        <div className="flex justify-between font-semibold text-emerald-700">
          <span>Divyangjan Concession ({ticket.fare.discountPercent}%)</span>
          <span>-&#8377;{ticket.fare.discountAmount}</span>
        </div>
        <div className="flex justify-between text-slate-600">
          <span>Resv + Superfast + GST</span>
          <span>
            &#8377;
            {ticket.fare.reservationCharge +
              ticket.fare.superfastCharge +
              ticket.fare.gstAmount}
          </span>
        </div>
        <div className="mt-1 flex justify-between border-t border-slate-200 pt-1 text-xs font-black text-slate-950">
          <span>Final Paid (UPI)</span>
          <span>&#8377;{ticket.fare.totalPayable}</span>
        </div>
      </div>

      <button
        type="button"
        onClick={onStartOver}
        aria-label="Start a new booking"
        className="mt-auto rounded-md bg-irctc-cta py-2 text-xs font-extrabold uppercase tracking-wide text-white"
      >
        Book Another Ticket
      </button>
    </div>
  );
};
