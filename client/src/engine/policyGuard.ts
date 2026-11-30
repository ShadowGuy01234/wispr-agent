import { checkDivyangjanEligibility } from "@shared/fareRules";
import type { AgentActionPlan, AgentActionType, AgentTurnRequest } from "@shared/types";
import { getNextMissingFieldPrompt } from "./localPlanner";

const MUTATION_ACTIONS: ReadonlySet<AgentActionType> = new Set([
  "DISMISS_POPUP",
  "FILL_SEARCH",
  "SEARCH_TRAINS",
  "SELECT_TRAIN_CLASS",
  "APPLY_QUOTA_CHANGE",
  "OPEN_PASSENGER_SCREEN",
  "AUTOFILL_PASSENGER_VAULT",
  "GENERATE_CAPTCHA",
  "VERIFY_CAPTCHA",
  "HANDOFF_UPI_PAYMENT"
]);

const PROGRESSION_ACTIONS: ReadonlySet<AgentActionType> = new Set([
  "SELECT_TRAIN_CLASS",
  "ASK_CONFIRMATION",
  "OPEN_PASSENGER_SCREEN",
  "AUTOFILL_PASSENGER_VAULT",
  "GENERATE_CAPTCHA",
  "VERIFY_CAPTCHA",
  "HANDOFF_UPI_PAYMENT"
]);

export interface GuardResult {
  plan: AgentActionPlan;
  interventions: string[];
  nextFailureCount: number;
  shouldSilenceVoice: boolean;
}

/**
 * Non-negotiable safety firewall executed on EVERY AgentActionPlan (Local or Groq)
 * before the UI Action Runner executes any step.
 */
export function applyPolicyGuard(
  rawPlan: AgentActionPlan,
  req: AgentTurnRequest
): GuardResult {
  const interventions: string[] = [];
  const plan: AgentActionPlan = {
    ...rawPlan,
    updatedSlots: { ...rawPlan.updatedSlots },
    steps: rawPlan.steps.map((s) => ({ ...s }))
  };

  // Rule 4: Payment Silence Lock (if already on PAYMENT, reject any voice turn)
  if (req.currentScreen === "PAYMENT") {
    interventions.push("Payment Silence Lock: Voice commands blocked during UPI payment.");
    return {
      plan: {
        ...plan,
        steps: [],
        speakText: "",
        needsConfirmation: false
      },
      interventions,
      nextFailureCount: req.failureCount,
      shouldSilenceVoice: true
    };
  }

  // Rule 1: Low Confidence / Blank Transcript 3-Strike Gate
  const isBlank = !req.transcript || !req.transcript.trim();
  const isLowConfidence = req.confidence > 0 && req.confidence < 0.6;

  if (isBlank || isLowConfidence) {
    const nextStrike = req.failureCount + 1;
    interventions.push(
      `Low Confidence Gate (confidence=${req.confidence.toFixed(2)}, strike=${nextStrike})`
    );

    const noisePrefix = req.ambientNoiseHigh
      ? "There is high background noise, please hold the phone closer. "
      : "";

    if (nextStrike === 1) {
      return {
        plan: {
          ...plan,
          updatedSlots: { ...req.slots },
          steps: [{ action: "SPEAK_ONLY", label: "Strike 1: Request clear repeat" }],
          speakText: `${noisePrefix}Sorry, I did not catch that. Please say it again.`,
          needsConfirmation: false
        },
        interventions,
        nextFailureCount: nextStrike,
        shouldSilenceVoice: false
      };
    }

    if (nextStrike === 2) {
      return {
        plan: {
          ...plan,
          updatedSlots: { ...req.slots },
          steps: [{ action: "SPEAK_ONLY", label: "Strike 2: Narrow down to 1 field" }],
          speakText: `${noisePrefix}${getNextMissingFieldPrompt(req.slots)}`,
          needsConfirmation: false
        },
        interventions,
        nextFailureCount: nextStrike,
        shouldSilenceVoice: false
      };
    }

    return {
      plan: {
        ...plan,
        updatedSlots: { ...req.slots },
        steps: [
          {
            action: "OPEN_TYPED_FALLBACK",
            label: "Strike 3: Surface typed fallback input drawer",
            field: "typedFallback"
          }
        ],
        speakText: `${noisePrefix}I am having trouble hearing clearly. I opened a text box below so you can type, or hold the mic to try again.`,
        needsConfirmation: false
      },
      interventions,
      nextFailureCount: nextStrike,
      shouldSilenceVoice: false
    };
  }

  // Rule 2: Quota Change Consent Lock
  const hasQuotaApply = plan.steps.some((s) => s.action === "APPLY_QUOTA_CHANGE");
  const explicitConsentGiven =
    req.quotaChangeConfirmed ||
    (req.currentScreen === "QUOTA_FALLBACK" &&
      /\b(haan|ha|han|yes|yeah|theek|thik|ok|okay|bilkul|ji)\b/i.test(req.transcript));

  if (hasQuotaApply && !explicitConsentGiven) {
    interventions.push(
      "Quota Change Consent Lock: Blocked silent HP -> GN switch; forcing explicit confirmation."
    );
    plan.updatedSlots.quota = "HP";
    plan.steps = plan.steps.map((s) =>
      s.action === "APPLY_QUOTA_CHANGE"
        ? {
            action: "REQUEST_QUOTA_FALLBACK",
            label: "Policy Guard: Require explicit consent before switching HP -> GN",
            field: "quotaFallback"
          }
        : s
    );
    plan.needsConfirmation = true;
    plan.speakText =
      "Divyangjan quota seats are full. Should I switch to General quota with your 75 percent concession active? Please say Yes or No.";
  }

  // Rule 3: Divyangjan Eligibility Lock (Tatkal / Vande Bharat)
  const eligibility = checkDivyangjanEligibility(
    plan.updatedSlots.trainNo,
    plan.updatedSlots.quota,
    plan.updatedSlots.concessionActive
  );
  if (!eligibility.allowed) {
    interventions.push(
      `Divyangjan Eligibility Lock: Blocked ${
        plan.updatedSlots.quota === "TQ" ? "Tatkal" : "Vande Bharat"
      } with concession active.`
    );
    plan.steps = plan.steps.filter((s) => !PROGRESSION_ACTIONS.has(s.action) && !MUTATION_ACTIONS.has(s.action));
    plan.steps.push({
      action: "ASK_CLARIFICATION",
      label: "Policy Guard: Divyangjan concession blocked on Tatkal/Vande Bharat",
      field: "quota"
    });
    plan.needsConfirmation = false;
    plan.speakText = eligibility.reason!;
  }

  // Rule 4b: Signal payment silence when transitioning into PAYMENT
  const willHandoffPayment = plan.steps.some((s) => s.action === "HANDOFF_UPI_PAYMENT");

  return {
    plan,
    interventions,
    nextFailureCount: 0,
    shouldSilenceVoice: willHandoffPayment
  };
}
