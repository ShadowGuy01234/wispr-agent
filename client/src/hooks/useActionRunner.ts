import { useCallback, useRef, useState } from "react";
import type { AgentActionPlan, AgentStep, IrctcScreen } from "@shared/types";
import { playEarcon } from "../audio/earcons";
import { formatCaptchaPhonetic, generateCaptchaCode } from "../engine/captcha";

export interface TraceLogEntry {
  id: string;
  time: string;
  engine: "local" | "groq" | "policy";
  summary: string;
  detail?: string;
}

interface ActionRunnerCallbacks {
  onSetScreen: (screen: IrctcScreen) => void;
  onSetPopupOpen: (open: boolean) => void;
  onSetActiveCaptcha: (code: string | null) => void;
  onResetBooking: () => void;
  onGoBack: () => void;
  onOpenTypedFallback: () => void;
  onSpeak: (text: string) => void;
  onAddTrace: (entry: Omit<TraceLogEntry, "id" | "time">) => void;
}

function sleep(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

export function useActionRunner(callbacks: ActionRunnerCallbacks) {
  const [isRunningSteps, setIsRunningSteps] = useState(false);
  const [highlightedField, setHighlightedField] = useState<string | null>(null);
  const runIdRef = useRef(0);

  const executePlan = useCallback(
    async (plan: AgentActionPlan, spokenOverride?: string) => {
      const currentRunId = ++runIdRef.current;
      setIsRunningSteps(true);

      let generatedCaptchaText: string | null = null;

      for (const step of plan.steps) {
        if (runIdRef.current !== currentRunId) return;

        setHighlightedField(step.field ?? null);
        playEarcon("stepTick");

        callbacks.onAddTrace({
          engine: plan.engine,
          summary: `${step.action}: ${step.label}`,
          detail: step.value ?? undefined
        });

        applySingleStep(step, {
          ...callbacks,
          onCaptchaGenerated: (code) => {
            generatedCaptchaText = code;
          }
        });

        // Paced ~600ms step execution so judges can visually track every automated IRCTC action
        if (step.action !== "SPEAK_ONLY") {
          await sleep(600);
        }
      }

      if (runIdRef.current !== currentRunId) return;
      setHighlightedField(null);
      setIsRunningSteps(false);

      let textToSpeak = spokenOverride ?? plan.speakText;
      if (generatedCaptchaText) {
        textToSpeak = `${textToSpeak} The CAPTCHA is: ${formatCaptchaPhonetic(
          generatedCaptchaText
        )}. Please read out the letters and numbers.`;
      }

      const willHandoffPayment = plan.steps.some(
        (s) => s.action === "HANDOFF_UPI_PAYMENT"
      );

      if (textToSpeak && !willHandoffPayment) {
        callbacks.onSpeak(textToSpeak);
      }

      return textToSpeak;
    },
    [callbacks]
  );

  return {
    isRunningSteps,
    highlightedField,
    executePlan
  };
}

function applySingleStep(
  step: AgentStep,
  callbacks: ActionRunnerCallbacks & { onCaptchaGenerated: (code: string) => void }
) {
  switch (step.action) {
    case "DISMISS_POPUP":
      callbacks.onSetPopupOpen(false);
      break;
    case "FILL_SEARCH":
      callbacks.onSetScreen("SEARCH");
      break;
    case "SEARCH_TRAINS":
      callbacks.onSetScreen("TRAIN_LIST");
      break;
    case "SELECT_TRAIN_CLASS":
      callbacks.onSetScreen("TRAIN_LIST");
      break;
    case "REQUEST_QUOTA_FALLBACK":
      callbacks.onSetScreen("QUOTA_FALLBACK");
      break;
    case "APPLY_QUOTA_CHANGE":
      callbacks.onSetScreen("CONFIRM_TRIP");
      break;
    case "ASK_CONFIRMATION":
      callbacks.onSetScreen("CONFIRM_TRIP");
      break;
    case "OPEN_PASSENGER_SCREEN":
      callbacks.onSetScreen("PASSENGER");
      break;
    case "AUTOFILL_PASSENGER_VAULT":
      callbacks.onSetScreen("PASSENGER");
      playEarcon("success");
      break;
    case "GENERATE_CAPTCHA": {
      const code = generateCaptchaCode(6);
      callbacks.onSetActiveCaptcha(code);
      callbacks.onCaptchaGenerated(code);
      callbacks.onSetScreen("CAPTCHA");
      break;
    }
    case "VERIFY_CAPTCHA":
      playEarcon("success");
      break;
    case "HANDOFF_UPI_PAYMENT":
      callbacks.onSetScreen("PAYMENT");
      break;
    case "OPEN_TYPED_FALLBACK":
      callbacks.onOpenTypedFallback();
      playEarcon("error");
      break;
    case "RESET_BOOKING":
      callbacks.onResetBooking();
      break;
    case "GO_BACK":
      callbacks.onGoBack();
      break;
    case "ASK_CLARIFICATION":
    case "SPEAK_ONLY":
      break;
  }
}
