import { checkDivyangjanEligibility } from "@shared/fareRules";
import {
  STATION_BY_CODE,
  TRAIN_BY_NO,
  findMatchingTrainSegments
} from "@shared/railwayData";
import type {
  AgentActionPlan,
  AgentStep,
  AgentTurnRequest,
  BookingSlots
} from "@shared/types";
import { formatCaptchaPhonetic, parseSpokenCaptcha } from "./captcha";
import { parseBookingUtterance } from "./parser";

function formatHumanDate(isoDate: string | null): string {
  if (!isoDate) return "";
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return isoDate;
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString("en-IN", { day: "numeric", month: "long" });
}

function buildTripReadBack(slots: BookingSlots): string {
  const fromName = slots.from ? STATION_BY_CODE[slots.from]?.officialName.replace(/ (Jn|NR|Central|Terminal|Terminus)$/i, "") : "";
  const toName = slots.to ? STATION_BY_CODE[slots.to]?.officialName.replace(/ (Jn|NR|Central|Terminal|Terminus)$/i, "") : "";
  const dateText = formatHumanDate(slots.date);
  const trainText = slots.trainName ?? (slots.trainNo ? `Train ${slots.trainNo}` : "Train");
  const classText =
    slots.travelClass === "3A"
      ? "3rd AC"
      : slots.travelClass === "2A"
      ? "2nd AC"
      : slots.travelClass === "1A"
      ? "1st AC"
      : slots.travelClass === "SL"
      ? "Sleeper"
      : slots.travelClass ?? "";
  const quotaText =
    slots.quota === "HP"
      ? "disability quota"
      : slots.quota === "GN" && slots.concessionActive
      ? "general quota with 75 percent concession"
      : "general quota";
  const companionText = slots.companion ? `, with ${slots.companion} as companion` : "";

  return `${fromName} to ${toName}, ${dateText}, ${trainText}, ${classText}, ${quotaText}${companionText}. Shall I proceed?`;
}

function getHelpPrompt(req: AgentTurnRequest): string {
  switch (req.currentScreen) {
    case "HOME":
    case "SEARCH":
      return "You can speak your full trip at once, like Gorakhpur to Kanpur, November 25, Chauri Chaura Express, 3rd AC disability ticket.";
    case "QUOTA_FALLBACK":
      return "Divyangjan seats are full. Say Yes to book in General quota with your 75 percent concession, or No to pick another train.";
    case "CONFIRM_TRIP":
      return "Say Yes to confirm these trip details, or say what to change, such as make it Sleeper.";
    case "CAPTCHA":
      return "Read out the 6 letters and numbers shown on screen, like A for Apple, 7.";
    case "TICKET":
      return "Say repeat to hear your PNR again, or start over to book a new ticket.";
    default:
      return "You can say repeat, go back, start over, or slower at any time.";
  }
}

export function getNextMissingFieldPrompt(slots: BookingSlots): string {
  if (!slots.from) {
    return "Which station are you boarding from? For example, Gorakhpur or Lucknow.";
  }
  if (!slots.to) {
    return "Which station are you traveling to? For example, Kanpur, Delhi, or Mumbai.";
  }
  if (!slots.date) {
    return "What date would you like to travel? For example, November 25 or tomorrow.";
  }
  if (!slots.travelClass) {
    return "Which travel class would you prefer? For example, 3rd AC, Sleeper, or Chair Car.";
  }
  return "Please share your journey details once more.";
}

export function planLocalTurn(req: AgentTurnRequest): AgentActionPlan {
  const parsed = parseBookingUtterance(
    req.transcript,
    req.slots,
    req.safeProfile.savedCompanions
  );

  // 1. Global commands first
  if (parsed.globalCommand) {
    switch (parsed.globalCommand) {
      case "REPEAT":
        return {
          engine: "local",
          transcript: req.transcript,
          confidence: req.confidence,
          updatedSlots: { ...req.slots },
          steps: [{ action: "SPEAK_ONLY", label: "Repeat last Saarthi message" }],
          speakText: "", // Caller fills with lastSpokenText
          needsConfirmation: false,
          globalCommand: "REPEAT"
        };
      case "SLOWER":
        return {
          engine: "local",
          transcript: req.transcript,
          confidence: req.confidence,
          updatedSlots: { ...req.slots },
          steps: [{ action: "SPEAK_ONLY", label: "Set speech rate to 0.78x" }],
          speakText: "Okay, I will speak more slowly from now on.",
          needsConfirmation: false,
          globalCommand: "SLOWER"
        };
      case "START_OVER":
      case "CANCEL":
        return {
          engine: "local",
          transcript: req.transcript,
          confidence: req.confidence,
          updatedSlots: {
            from: null,
            to: null,
            date: null,
            trainNo: null,
            trainName: null,
            travelClass: null,
            quota: "HP",
            concessionActive: true,
            companion: null
          },
          steps: [{ action: "RESET_BOOKING", label: "Reset booking and return to HOME" }],
          speakText:
            parsed.globalCommand === "CANCEL"
              ? "Booking cancelled. Tell me whenever you want to start a new trip."
              : "Starting a new booking. Where would you like to travel from and to?",
          needsConfirmation: false,
          globalCommand: parsed.globalCommand
        };
      case "GO_BACK":
        return {
          engine: "local",
          transcript: req.transcript,
          confidence: req.confidence,
          updatedSlots: { ...req.slots },
          steps: [{ action: "GO_BACK", label: "Navigate back one screen" }],
          speakText: "Moved back to the previous screen.",
          needsConfirmation: false,
          globalCommand: "GO_BACK"
        };
      case "HELP":
        return {
          engine: "local",
          transcript: req.transcript,
          confidence: req.confidence,
          updatedSlots: { ...req.slots },
          steps: [{ action: "SPEAK_ONLY", label: "Speak context-aware screen help" }],
          speakText: getHelpPrompt(req),
          needsConfirmation: false,
          globalCommand: "HELP"
        };
    }
  }

  // 2. Screen-specific handling: CAPTCHA
  if (req.currentScreen === "CAPTCHA" && req.activeCaptcha) {
    const recognized = parseSpokenCaptcha(req.transcript);
    const expected = req.activeCaptcha.toUpperCase();

    if (recognized === expected) {
      return {
        engine: "local",
        transcript: req.transcript,
        confidence: req.confidence,
        updatedSlots: { ...req.slots },
        steps: [
          {
            action: "VERIFY_CAPTCHA",
            label: `Verified CAPTCHA ${expected}`,
            field: "captcha",
            value: expected
          },
          {
            action: "HANDOFF_UPI_PAYMENT",
            label: "Slide off-screen for silent UPI fingerprint payment",
            field: "payment"
          }
        ],
        speakText:
          "CAPTCHA verified. Opening UPI payment now. Saarthi is pausing voice and mic for banking security. Please pay with your fingerprint.",
        needsConfirmation: false,
        globalCommand: null
      };
    }

    const phonetic = formatCaptchaPhonetic(expected);
    return {
      engine: "local",
      transcript: req.transcript,
      confidence: req.confidence,
      updatedSlots: { ...req.slots },
      steps: [
        {
          action: "SPEAK_ONLY",
          label: `CAPTCHA mismatch (heard: ${recognized || "empty"})`,
          field: "captcha",
          value: recognized
        }
      ],
      speakText: recognized
        ? `I heard ${recognized.split("").join(" ")}, which did not match. Please try again: ${phonetic}.`
        : `I could not catch the CAPTCHA. Please repeat: ${phonetic}.`,
      needsConfirmation: false,
      globalCommand: null
    };
  }

  // 3. Screen-specific handling: QUOTA_FALLBACK
  if (req.currentScreen === "QUOTA_FALLBACK") {
    if (parsed.polarity === "YES") {
      const updated: BookingSlots = {
        ...req.slots,
        quota: "GN",
        concessionActive: true
      };
      return {
        engine: "local",
        transcript: req.transcript,
        confidence: req.confidence,
        updatedSlots: updated,
        steps: [
          {
            action: "APPLY_QUOTA_CHANGE",
            label: "Switch quota HP -> GN while keeping 75% concession active",
            field: "quota",
            value: "GN"
          },
          {
            action: "ASK_CONFIRMATION",
            label: "Read back updated trip with General quota + Concession",
            value: buildTripReadBack(updated)
          }
        ],
        speakText: `Seats are available in General quota with your 75 percent concession applied. ${buildTripReadBack(
          updated
        )}`,
        needsConfirmation: true,
        globalCommand: null
      };
    }

    if (parsed.polarity === "NO") {
      return {
        engine: "local",
        transcript: req.transcript,
        confidence: req.confidence,
        updatedSlots: { ...req.slots },
        steps: [
          {
            action: "SPEAK_ONLY",
            label: "User declined General fallback; asking for alternate date or train"
          }
        ],
        speakText:
          "Okay, keeping the quota unchanged. Would you like to check a different date or train?",
        needsConfirmation: false,
        globalCommand: null
      };
    }
  }

  // 4. Screen-specific handling: CONFIRM_TRIP
  if (req.currentScreen === "CONFIRM_TRIP" && parsed.polarity === "YES" && !parsed.hasSelfCorrection) {
    const last4 = req.safeProfile.maskedDisabilityLast4;
    const companionLabel = req.slots.companion
      ? ` along with companion ${req.slots.companion}`
      : "";
    return {
      engine: "local",
      transcript: req.transcript,
      confidence: req.confidence,
      updatedSlots: { ...req.slots },
      steps: [
        {
          action: "OPEN_PASSENGER_SCREEN",
          label: "Open IRCTC passenger details screen"
        },
        {
          action: "AUTOFILL_PASSENGER_VAULT",
          label: `Autofill on-device vault (${req.safeProfile.passengerName}, ID ending ${last4})`,
          field: "passengerVault",
          value: `XXXXXXX${last4}`
        },
        {
          action: "GENERATE_CAPTCHA",
          label: "Generate 6-character phonetic CAPTCHA",
          field: "captcha"
        }
      ],
      speakText: `Passenger details filled from your on-device vault, disability ID ending in ${last4.split("").join(" ")}${companionLabel}.`,
      needsConfirmation: false,
      globalCommand: null
    };
  }

  // 5. Screen-specific handling: TICKET
  if (req.currentScreen === "TICKET") {
    return {
      engine: "local",
      transcript: req.transcript,
      confidence: req.confidence,
      updatedSlots: { ...req.slots },
      steps: [{ action: "SPEAK_ONLY", label: "On confirmed ticket screen" }],
      speakText:
        "Your ticket is confirmed. Say start over to book another trip, or repeat to hear your PNR details.",
      needsConfirmation: false,
      globalCommand: null
    };
  }

  // 6. Disambiguation check before slot progression
  if (parsed.disambiguationStations.length >= 2) {
    const [a, b] = parsed.disambiguationStations;
    return {
      engine: "local",
      transcript: req.transcript,
      confidence: req.confidence,
      updatedSlots: parsed.updatedSlots,
      steps: [
        {
          action: "ASK_CLARIFICATION",
          label: `Disambiguate stations: ${a.code} vs ${b.code}`,
          value: `${a.code}/${b.code}`
        }
      ],
      speakText: `Did you mean ${a.officialName} (${a.code}) or ${b.officialName} (${b.code})?`,
      needsConfirmation: false,
      globalCommand: null,
      disambiguationOptions: [
        `${a.officialName} (${a.code})`,
        `${b.officialName} (${b.code})`
      ]
    };
  }

  if (parsed.disambiguationTrains.length >= 2) {
    const [a, b] = parsed.disambiguationTrains;
    return {
      engine: "local",
      transcript: req.transcript,
      confidence: req.confidence,
      updatedSlots: parsed.updatedSlots,
      steps: [
        {
          action: "ASK_CLARIFICATION",
          label: `Disambiguate trains: ${a.trainNo} vs ${b.trainNo}`,
          value: `${a.trainNo}/${b.trainNo}`
        }
      ],
      speakText: `Did you mean ${a.trainName} or ${b.trainName}?`,
      needsConfirmation: false,
      globalCommand: null,
      disambiguationOptions: [
        `${a.trainName} (${a.trainNo})`,
        `${b.trainName} (${b.trainNo})`
      ]
    };
  }

  const slots = { ...parsed.updatedSlots };

  // 7. Early Divyangjan Guardrail Check (even if route slots aren't all filled yet)
  const earlyEligibility = checkDivyangjanEligibility(
    slots.trainNo,
    slots.quota,
    slots.concessionActive
  );
  if (!earlyEligibility.allowed) {
    return {
      engine: "local",
      transcript: req.transcript,
      confidence: req.confidence,
      updatedSlots: slots,
      steps: [
        {
          action: "ASK_CLARIFICATION",
          label: "Divyangjan eligibility guardrail triggered",
          field: "quota",
          value: slots.trainNo ?? slots.quota
        }
      ],
      speakText: earlyEligibility.reason!,
      needsConfirmation: false,
      globalCommand: null
    };
  }

  // 8. Check missing required slots one at a time
  if (!slots.from || !slots.to || !slots.date || !slots.travelClass) {
    const steps: AgentStep[] = [];
    if (req.popupOpen && parsed.hasBookingIntent) {
      steps.push({
        action: "DISMISS_POPUP",
        label: "Dismiss IRCTC welcome alert popup",
        field: "popup"
      });
    }
    steps.push({
      action: "SPEAK_ONLY",
      label: "Ask for single missing booking detail"
    });
    return {
      engine: "local",
      transcript: req.transcript,
      confidence: req.confidence,
      updatedSlots: slots,
      steps,
      speakText: getNextMissingFieldPrompt(slots),
      needsConfirmation: false,
      globalCommand: null
    };
  }

  // 9. Resolve matching train on route
  const matching = findMatchingTrainSegments(slots.from, slots.to, slots.trainNo);
  if (matching.length === 0) {
    return {
      engine: "local",
      transcript: req.transcript,
      confidence: req.confidence,
      updatedSlots: slots,
      steps: [
        {
          action: "ASK_CLARIFICATION",
          label: `No seeded trains found for ${slots.from} -> ${slots.to}`
        }
      ],
      speakText: `No direct train found in the seeded catalog from ${
        STATION_BY_CODE[slots.from]?.officialName ?? slots.from
      } to ${
        STATION_BY_CODE[slots.to]?.officialName ?? slots.to
      }. Would you like to check Gorakhpur, Lucknow, Kanpur, Delhi, or Mumbai routes?`,
      needsConfirmation: false,
      globalCommand: null
    };
  }

  // If user requested a specific train that doesn't run on from->to
  if (slots.trainNo && matching[0].train.trainNo !== slots.trainNo) {
    const requestedTrain = TRAIN_BY_NO[slots.trainNo];
    return {
      engine: "local",
      transcript: req.transcript,
      confidence: req.confidence,
      updatedSlots: { ...slots, trainNo: null, trainName: null },
      steps: [
        {
          action: "ASK_CLARIFICATION",
          label: `Train ${slots.trainNo} does not serve ${slots.from} -> ${slots.to}`
        }
      ],
      speakText: `${requestedTrain?.trainName ?? slots.trainNo} does not run on this route. Should I check ${matching[0].train.trainName} instead?`,
      needsConfirmation: false,
      globalCommand: null
    };
  }

  const chosenSegment = matching[0];
  slots.trainNo = chosenSegment.train.trainNo;
  slots.trainName = chosenSegment.train.trainName;

  // Ensure selected class exists on chosen train, otherwise pick best available
  if (slots.travelClass && !chosenSegment.train.classes.includes(slots.travelClass)) {
    const fallbackClass = chosenSegment.train.classes.includes("CC")
      ? "CC"
      : chosenSegment.train.classes[0];
    return {
      engine: "local",
      transcript: req.transcript,
      confidence: req.confidence,
      updatedSlots: slots,
      steps: [
        {
          action: "ASK_CLARIFICATION",
          label: `Class ${slots.travelClass} unavailable on ${chosenSegment.train.trainNo}`
        }
      ],
      speakText: `${chosenSegment.train.trainName} does not have ${slots.travelClass} class. Available classes are ${chosenSegment.train.classes.join(
        ", "
      )}. Should I select ${fallbackClass}?`,
      needsConfirmation: false,
      globalCommand: null
    };
  }

  // 10. Build UI Automation Steps (Popup -> Search -> Train & Class -> Fallback or Confirm)
  const steps: AgentStep[] = [];
  if (req.popupOpen) {
    steps.push({
      action: "DISMISS_POPUP",
      label: "Dismiss IRCTC alert popup",
      field: "popup"
    });
  }

  steps.push({
    action: "FILL_SEARCH",
    label: `Fill search: ${slots.from} -> ${slots.to}, ${slots.date}, ${slots.travelClass}, ${slots.quota}`,
    field: "searchForm",
    value: `${slots.from} -> ${slots.to}`
  });

  steps.push({
    action: "SEARCH_TRAINS",
    label: `Search trains on ${slots.from} -> ${slots.to}`,
    field: "trainList"
  });

  steps.push({
    action: "SELECT_TRAIN_CLASS",
    label: `Select ${slots.trainNo} ${slots.trainName} (${slots.travelClass})`,
    field: `train-${slots.trainNo}-${slots.travelClass}`,
    value: `${slots.trainNo} ${slots.travelClass}`
  });

  // Check 0-seat Divyangjan fallback rule
  if (slots.quota === "HP" && req.hpSeatsAvailable <= 0) {
    steps.push({
      action: "REQUEST_QUOTA_FALLBACK",
      label: "Divyangjan (HP) seats = 0; request explicit consent for General (GN)",
      field: "quotaFallback",
      value: "HP -> GN (75% concession kept)"
    });
    return {
      engine: "local",
      transcript: req.transcript,
      confidence: req.confidence,
      updatedSlots: slots,
      steps,
      speakText: `All Divyangjan quota seats on ${slots.trainName} are full, but General quota seats are available with your 75 percent concession still active. Should I switch to General quota? Please say Yes or No.`,
      needsConfirmation: true,
      globalCommand: null
    };
  }

  const readBack = buildTripReadBack(slots);
  steps.push({
    action: "ASK_CONFIRMATION",
    label: "Read back complete trip summary for explicit confirmation",
    value: readBack
  });

  return {
    engine: "local",
    transcript: req.transcript,
    confidence: req.confidence,
    updatedSlots: slots,
    steps,
    speakText: readBack,
    needsConfirmation: true,
    globalCommand: null
  };
}
