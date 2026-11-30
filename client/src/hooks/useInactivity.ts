import { useEffect, useRef } from "react";
import type { BookingSlots, IrctcScreen } from "@shared/types";

interface UseInactivityOptions {
  currentScreen: IrctcScreen;
  slots: BookingSlots;
  isListening: boolean;
  isRunningSteps: boolean;
  lastActivityAt: number;
  onPromptCheckIn: (text: string) => void;
  onSaveDraftAndPause: (text: string) => void;
}

/**
 * 60s inactivity: asks "Kya aap wahan hain?"
 * 180s inactivity: persists draft to localStorage and pauses cleanly.
 */
export function useInactivity({
  currentScreen,
  slots,
  isListening,
  isRunningSteps,
  lastActivityAt,
  onPromptCheckIn,
  onSaveDraftAndPause
}: UseInactivityOptions) {
  const prompted60Ref = useRef(false);
  const paused180Ref = useRef(false);

  useEffect(() => {
    prompted60Ref.current = false;
    paused180Ref.current = false;
  }, [lastActivityAt]);

  useEffect(() => {
    const hasProgress = Boolean(slots.from || slots.to || slots.date || slots.travelClass);
    const activeEligible =
      currentScreen !== "PAYMENT" &&
      currentScreen !== "TICKET" &&
      (currentScreen !== "HOME" || hasProgress);

    if (!activeEligible || isListening || isRunningSteps) {
      return;
    }

    const interval = window.setInterval(() => {
      const elapsed = Date.now() - lastActivityAt;
      if (elapsed >= 60_000 && !prompted60Ref.current) {
        prompted60Ref.current = true;
        onPromptCheckIn(
          "Are you still there? Hold the talk button to continue your booking."
        );
      }
      if (elapsed >= 180_000 && !paused180Ref.current) {
        paused180Ref.current = true;
        onSaveDraftAndPause(
          "Your booking draft has been saved on this device. Hold the talk button whenever you are ready to resume."
        );
      }
    }, 2000);

    return () => window.clearInterval(interval);
  }, [
    currentScreen,
    slots,
    isListening,
    isRunningSteps,
    lastActivityAt,
    onPromptCheckIn,
    onSaveDraftAndPause
  ]);
}
