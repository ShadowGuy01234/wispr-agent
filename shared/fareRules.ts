import { SEEDED_TRAINS, TRAIN_BY_NO } from "./railwayData";
import type {
  FareBreakdown,
  LocalPassengerVault,
  QuotaCode,
  TrainRecord,
  TravelClass
} from "./types";

export const DEFAULT_PASSENGER_VAULT: LocalPassengerVault = {
  passengerName: "Anurag",
  age: 21,
  gender: "M",
  railwayDisabilityId: "05042024821",
  companions: [
    {
      name: "Saksham",
      age: 21,
      gender: "M",
      idRefLabel: "Saved Companion ID [Redacted - On-Device Only]"
    }
  ]
};

export function maskDisabilityId(id: string): {
  masked: string;
  last4: string;
  spokenLast4: string;
} {
  const cleaned = id.replace(/\D/g, "");
  const last4 = cleaned.slice(-4).padStart(4, "0");
  const maskedLen = Math.max(4, cleaned.length - 4);
  const masked = `${"X".repeat(maskedLen)}${last4}`;
  const spokenDigits = last4.split("").join(" ");
  return {
    masked,
    last4,
    spokenLast4: `last four digits ${spokenDigits}`
  };
}

export function getConcessionDiscountPercent(
  travelClass: TravelClass,
  quota: QuotaCode,
  concessionActive: boolean,
  divyangjanEligible: boolean
): number {
  if (!concessionActive || !divyangjanEligible || quota === "TQ") {
    return 0;
  }
  if (travelClass === "1A" || travelClass === "2A") {
    return 50;
  }
  if (travelClass === "EC") {
    return 0;
  }
  // SL, 3E, 3A, CC, 2S
  return 75;
}

export function getSegmentBaseFare(
  train: TrainRecord,
  travelClass: TravelClass,
  segmentFraction = 1
): number {
  const fullFare =
    train.baseFares[travelClass] ??
    train.baseFares["3A"] ??
    train.baseFares["CC"] ??
    train.baseFares["SL"] ??
    500;

  if (segmentFraction >= 0.99) {
    return fullFare;
  }

  const rawScaled = Math.round((fullFare * segmentFraction) / 5) * 5;
  const minFloor = travelClass === "SL" ? 120 : travelClass === "2S" ? 80 : 450;
  return Math.max(minFloor, rawScaled);
}

const RESERVATION_CHARGE: Record<TravelClass, number> = {
  SL: 20,
  "3A": 40,
  "3E": 40,
  CC: 40,
  "2A": 50,
  "1A": 60,
  EC: 60,
  "2S": 15
};

const SUPERFAST_SURCHARGE: Record<TravelClass, number> = {
  SL: 30,
  "3A": 45,
  "3E": 45,
  "2A": 45,
  CC: 45,
  "1A": 75,
  EC: 75,
  "2S": 15
};

const AC_CLASSES: ReadonlySet<TravelClass> = new Set([
  "1A",
  "2A",
  "3A",
  "3E",
  "CC",
  "EC"
]);

export function calculateDivyangjanFare(params: {
  trainNo: string;
  travelClass: TravelClass;
  quota: QuotaCode;
  concessionActive: boolean;
  hasCompanion: boolean;
  segmentFraction?: number;
}): FareBreakdown {
  const train = TRAIN_BY_NO[params.trainNo] ?? SEEDED_TRAINS[0];
  const passengerCount = params.hasCompanion ? 2 : 1;
  const baseFarePerPerson = getSegmentBaseFare(
    train,
    params.travelClass,
    params.segmentFraction ?? 1
  );
  const totalBaseFare = baseFarePerPerson * passengerCount;

  const discountPercent = getConcessionDiscountPercent(
    params.travelClass,
    params.quota,
    params.concessionActive,
    train.divyangjanEligible
  );

  const discountAmount = Math.round((totalBaseFare * discountPercent) / 100);
  const discountedBaseFare = totalBaseFare - discountAmount;

  const reservationCharge =
    (RESERVATION_CHARGE[params.travelClass] ?? 40) * passengerCount;
  const isSuperfast =
    train.trainNo.startsWith("12") || train.trainNo.startsWith("22");
  const superfastCharge = isSuperfast
    ? (SUPERFAST_SURCHARGE[params.travelClass] ?? 45) * passengerCount
    : 0;

  const preTaxSubtotal = discountedBaseFare + reservationCharge + superfastCharge;
  const gstAmount = AC_CLASSES.has(params.travelClass)
    ? Math.round(preTaxSubtotal * 0.05)
    : 0;
  const totalPayable = preTaxSubtotal + gstAmount;

  return {
    passengerCount,
    baseFarePerPerson,
    totalBaseFare,
    discountPercent,
    discountAmount,
    discountedBaseFare,
    reservationCharge,
    superfastCharge,
    gstAmount,
    totalPayable,
    concessionApplied: discountPercent > 0
  };
}

export interface EligibilityCheckResult {
  allowed: boolean;
  reason?: string;
}

export function checkDivyangjanEligibility(
  trainNo: string | null,
  quota: QuotaCode,
  concessionActive: boolean
): EligibilityCheckResult {
  if (!concessionActive) {
    return { allowed: true };
  }

  if (quota === "TQ") {
    return {
      allowed: false,
      reason:
        "Divyangjan concession is not allowed on Tatkal tickets. Would you like me to check General quota with your concession instead?"
    };
  }

  if (trainNo) {
    const train = TRAIN_BY_NO[trainNo];
    if (train && !train.divyangjanEligible) {
      return {
        allowed: false,
        reason: `Divyangjan concession is not available on ${train.trainName}. You can choose another train on this route like Gorakhdham or Intercity.`
      };
    }
  }

  return { allowed: true };
}

export function allocateDivyangjanBerths(
  travelClass: TravelClass,
  hasCompanion: boolean
): Array<{ coach: string; berthNo: number; berthType: string }> {
  const coachPrefix: Record<TravelClass, string> = {
    "1A": "H1",
    "2A": "A2",
    "3A": "B3",
    "3E": "M2",
    SL: "S4",
    CC: "C2",
    EC: "E1",
    "2S": "D3"
  };

  const coach = coachPrefix[travelClass] ?? "B3";
  const isChair = travelClass === "CC" || travelClass === "EC" || travelClass === "2S";

  if (isChair) {
    const primary = { coach, berthNo: 14, berthType: "Window (Divyangjan)" };
    if (!hasCompanion) return [primary];
    return [primary, { coach, berthNo: 15, berthType: "Aisle (Escort)" }];
  }

  const primary = { coach, berthNo: 17, berthType: "Lower Berth" };
  if (!hasCompanion) return [primary];
  return [primary, { coach, berthNo: 18, berthType: "Middle Berth" }];
}
