import React from "react";
import { ChevronLeft } from "lucide-react";

interface IrctcHeaderProps {
  title?: string;
  subtitle?: string;
  showBack?: boolean;
  mockTalkBack?: boolean;
  onBack?: () => void;
  onSpeakMockTalkBack: (msg: string) => void;
}

export const IrctcHeader: React.FC<IrctcHeaderProps> = ({
  title = "IRCTC RAIL CONNECT",
  subtitle,
  showBack = true,
  mockTalkBack = false,
  onBack,
  onSpeakMockTalkBack
}) => {
  const handleBack = () => {
    if (mockTalkBack) {
      onSpeakMockTalkBack("Unlabeled button, double tap to activate");
    } else if (onBack) {
      onBack();
    }
  };

  return (
    <header className="irctc-header-gradient shrink-0 px-3 pb-2.5 pt-1.5 text-white shadow-sm">
      <div className="relative flex min-h-[34px] items-center justify-center">
        {showBack && (
          <button
            type="button"
            onClick={handleBack}
            aria-label={mockTalkBack ? "Unlabeled button" : "Go back"}
            className="absolute left-0 rounded-full p-1 text-white/95 hover:bg-white/15"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
        )}
        <div className="px-7 text-center">
          <p className="truncate text-[13px] font-bold uppercase tracking-wide">
            {title}
          </p>
          {subtitle && (
            <p className="truncate text-[10px] font-medium text-white/90">{subtitle}</p>
          )}
        </div>
      </div>
    </header>
  );
};
