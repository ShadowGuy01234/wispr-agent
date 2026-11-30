import React from "react";
import {
  BedDouble,
  Bus,
  CreditCard,
  FileText,
  Home,
  Hotel,
  MoreHorizontal,
  Palmtree,
  Plane,
  Play,
  ShoppingBag,
  ShoppingCart,
  Smartphone,
  TrainFront,
  User,
  Utensils
} from "lucide-react";

interface IrctcHomeScreenProps {
  mockTalkBack: boolean;
  onOpenSearch: () => void;
  onSpeakMockTalkBack: (msg: string) => void;
}

const TOP_SERVICES = [
  { id: "train", label: "Train", icon: TrainFront, color: "text-purple-700", primary: true },
  { id: "flights", label: "Flights", icon: Plane, color: "text-sky-700", primary: false },
  { id: "bus", label: "Bus", icon: Bus, color: "text-blue-700", primary: false },
  { id: "hotel", label: "Hotel", icon: Hotel, color: "text-blue-800", primary: false },
  { id: "tourism", label: "Tourism", icon: Palmtree, color: "text-teal-700", primary: false },
  { id: "youtube", label: "IRCTC on YouTube", icon: Play, color: "text-amber-600", primary: false },
  { id: "retiring", label: "Retiring Room", icon: BedDouble, color: "text-slate-700", primary: false },
  { id: "food", label: "Order Food In Train", icon: Utensils, color: "text-blue-700", primary: false },
  { id: "cards", label: "Co Branded Cards", icon: CreditCard, color: "text-emerald-600", primary: false }
];

const SHOP_SERVICES = [
  { id: "recharge", label: "Recharge & Bills", icon: Smartphone, color: "text-sky-600" },
  { id: "grocery", label: "Grocery", icon: ShoppingBag, color: "text-orange-600" },
  { id: "kitchen", label: "Kitchen", icon: Utensils, color: "text-slate-700" },
  { id: "apparel", label: "Apparel", icon: User, color: "text-indigo-600" },
  { id: "mall", label: "Yatri Mall", icon: ShoppingCart, color: "text-blue-700" }
];

export const IrctcHomeScreen: React.FC<IrctcHomeScreenProps> = ({
  mockTalkBack,
  onOpenSearch,
  onSpeakMockTalkBack
}) => {
  const handleTap = (isPrimary: boolean) => {
    if (mockTalkBack) {
      onSpeakMockTalkBack("Unlabeled button, double tap to activate");
      return;
    }
    if (isPrimary) {
      onOpenSearch();
    }
  };

  return (
    <div className="flex flex-1 flex-col justify-between overflow-y-auto bg-irctc-canvas text-slate-900">
      <div>
        {mockTalkBack && (
          <div className="border-b border-amber-300 bg-amber-50 px-3 py-1.5 text-[10px] font-semibold text-amber-950">
            Before Saarthi (Mock TalkBack): Tap any icon to hear unlabeled clutter.
          </div>
        )}

        {/* Primary 5-col white tile grid matching real IRCTC Home */}
        <div className="bg-white px-2.5 pb-3 pt-2.5 shadow-sm">
          <div className="grid grid-cols-5 gap-x-1.5 gap-y-3">
            {TOP_SERVICES.map((svc) => {
              const Icon = svc.icon;
              return (
                <button
                  key={svc.id}
                  type="button"
                  onClick={() => handleTap(svc.primary)}
                  aria-label={mockTalkBack ? "Unlabeled button" : svc.label}
                  className="group flex flex-col items-center gap-1 text-center"
                >
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl border bg-white shadow-sm transition ${
                      svc.primary
                        ? "border-purple-200 ring-1 ring-purple-100 group-hover:border-irctc-coral"
                        : "border-slate-200/80"
                    }`}
                  >
                    <Icon className={`h-5 w-5 ${svc.color}`} aria-hidden="true" />
                  </div>
                  <span
                    className={`text-[9.5px] font-medium leading-tight ${
                      svc.id === "cards" ? "text-emerald-600" : "text-slate-700"
                    }`}
                  >
                    {svc.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* BILLS & SHOP section matching real IRCTC Home */}
        <div className="mt-2 bg-white px-2.5 pb-3 pt-2 shadow-sm">
          <p className="mb-2 text-center text-[11px] font-bold tracking-wider text-slate-800">
            BILLS &amp; SHOP
          </p>
          <div className="grid grid-cols-5 gap-1.5">
            {SHOP_SERVICES.map((svc) => {
              const Icon = svc.icon;
              return (
                <button
                  key={svc.id}
                  type="button"
                  onClick={() => handleTap(false)}
                  aria-label={mockTalkBack ? "Unlabeled button" : svc.label}
                  className="flex flex-col items-center gap-1 text-center"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200/80 bg-white shadow-sm">
                    <Icon className={`h-4 w-4 ${svc.color}`} aria-hidden="true" />
                  </div>
                  <span className="text-[9.5px] font-medium leading-tight text-slate-700">
                    {svc.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom IRCTC Navigation Bar matching screenshot */}
      <nav
        aria-label="IRCTC bottom navigation"
        className="mt-auto grid grid-cols-5 border-t border-slate-200 bg-white py-1.5 text-[9.5px] font-medium text-slate-600"
      >
        <button
          type="button"
          onClick={() => handleTap(false)}
          aria-label={mockTalkBack ? "Unlabeled button" : "Home"}
          className="flex flex-col items-center gap-0.5 text-irctc-coral"
        >
          <Home className="h-4 w-4" aria-hidden="true" />
          <span className="font-semibold">Home</span>
        </button>
        <button
          type="button"
          onClick={() => handleTap(false)}
          aria-label={mockTalkBack ? "Unlabeled button" : "Account"}
          className="flex flex-col items-center gap-0.5"
        >
          <User className="h-4 w-4" aria-hidden="true" />
          <span>Account</span>
        </button>
        <button
          type="button"
          onClick={() => handleTap(false)}
          aria-label={mockTalkBack ? "Unlabeled button" : "Shop"}
          className="flex flex-col items-center gap-0.5"
        >
          <ShoppingCart className="h-4 w-4" aria-hidden="true" />
          <span>Shop</span>
        </button>
        <button
          type="button"
          onClick={() => handleTap(false)}
          aria-label={mockTalkBack ? "Unlabeled button" : "Transactions"}
          className="flex flex-col items-center gap-0.5"
        >
          <FileText className="h-4 w-4" aria-hidden="true" />
          <span>Transactions</span>
        </button>
        <button
          type="button"
          onClick={() => handleTap(false)}
          aria-label={mockTalkBack ? "Unlabeled button" : "More"}
          className="flex flex-col items-center gap-0.5"
        >
          <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
          <span>More</span>
        </button>
      </nav>
    </div>
  );
};
