export type TravelClass = "SL" | "3E" | "3A" | "2A" | "1A" | "CC" | "EC" | "2S";
export type QuotaCode = "HP" | "GN" | "TQ"; // HP = Divyangjan, GN = General, TQ = Tatkal

export type IrctcScreen =
  | "HOME"
  | "SEARCH"
  | "TRAIN_LIST"
  | "CONFIRM_TRIP"
  | "QUOTA_FALLBACK"
  | "PASSENGER"
  | "CAPTCHA"
  | "PAYMENT"
  | "TICKET";

export type AgentActionType =
  | "DISMISS_POPUP"
  | "FILL_SEARCH"
  | "SEARCH_TRAINS"
  | "SELECT_TRAIN_CLASS"
  | "ASK_CLARIFICATION"
  | "REQUEST_QUOTA_FALLBACK"
  | "APPLY_QUOTA_CHANGE"
  | "ASK_CONFIRMATION"
  | "OPEN_PASSENGER_SCREEN"
  | "AUTOFILL_PASSENGER_VAULT"
  | "GENERATE_CAPTCHA"
  | "VERIFY_CAPTCHA"
  | "HANDOFF_UPI_PAYMENT"
  | "OPEN_TYPED_FALLBACK"
  | "RESET_BOOKING"
  | "GO_BACK"
  | "SPEAK_ONLY";

export type GlobalCommandType =
  | "REPEAT"
  | "GO_BACK"
  | "START_OVER"
  | "CANCEL"
  | "SLOWER"
  | "HELP";

export interface BookingSlots {
  from: string | null;          // Canonical station code e.g. "GKP"
  to: string | null;            // Canonical station code e.g. "CNB"
  date: string | null;          // YYYY-MM-DD
  trainNo: string | null;       // e.g. "15004"
  trainName: string | null;     // e.g. "Chauri Chaura Express"
  travelClass: TravelClass | null;
  quota: QuotaCode;             // Defaults to "HP"
  concessionActive: boolean;    // Remains true even after HP -> GN fallback
  companion: string | null;     // e.g. "Saksham"
}

export interface AgentStep {
  action: AgentActionType;
  label: string;                // Human-readable log entry for Agent Trace panel
  field?: string | null;        // Optional highlight target
  value?: string | null;        // Optional value displayed during animation
}

export interface AgentActionPlan {
  engine: "local" | "groq";
  transcript: string;
  confidence: number;           // 0.0 to 1.0
  updatedSlots: BookingSlots;
  steps: AgentStep[];
  speakText: string;            // Concise Hinglish response spoken + displayed
  needsConfirmation: boolean;
  globalCommand: GlobalCommandType | null;
  disambiguationOptions?: string[];
}

export interface SafeProfileContext {
  passengerName: string;
  hasDisabilityId: boolean;
  maskedDisabilityLast4: string; // e.g. "4821" (never full 11 digits)
  savedCompanions: string[];     // e.g. ["Saksham"]
}

export interface LocalPassengerVault {
  passengerName: string;
  age: number;
  gender: "M" | "F" | "O";
  railwayDisabilityId: string;   // 11-digit mock Railway Concession Card ID
  companions: Array<{
    name: string;
    age: number;
    gender: "M" | "F" | "O";
    idRefLabel: string;          // e.g. "Verified Companion ID (Stored On-Device)"
  }>;
}

export interface EngineStatusResponse {
  sttAvailable: boolean;         // true if ASSEMBLYAI_API_KEY is present
  ttsAvailable: boolean;         // true if ASSEMBLYAI_API_KEY is present
  agentAvailable: boolean;       // true if GROQ_API_KEY is present
  defaultSttMode: "assemblyai" | "web-speech";
  defaultTtsMode: "assemblyai" | "browser";
  defaultAgentMode: "groq" | "local";
  groqModel: string;
}

export interface AgentTurnRequest {
  transcript: string;
  confidence: number;
  ambientNoiseHigh: boolean;
  currentScreen: IrctcScreen;
  popupOpen: boolean;
  slots: BookingSlots;
  hpSeatsAvailable: number;      // 4 or 0 (from Demo Lab toggle)
  quotaChangeConfirmed: boolean;
  activeCaptcha: string | null;
  failureCount: number;
  safeProfile: SafeProfileContext;
}

export interface StationRecord {
  code: string;
  officialName: string;
  cityGroup: string;
  aliases: string[];
}

export interface TrainStop {
  stationCode: string;
  arrival: string | null;
  departure: string | null;
  dayOffset?: number;
}

export interface TrainRecord {
  trainNo: string;
  trainName: string;
  aliases: string[];
  stops: TrainStop[];
  classes: TravelClass[];
  baseFares: Partial<Record<TravelClass, number>>;
  divyangjanEligible: boolean;
  durationSummary?: string;
}

export interface FareBreakdown {
  passengerCount: number;
  baseFarePerPerson: number;
  totalBaseFare: number;
  discountPercent: number;
  discountAmount: number;
  discountedBaseFare: number;
  reservationCharge: number;
  superfastCharge: number;
  gstAmount: number;
  totalPayable: number;
  concessionApplied: boolean;
}

export interface ConfirmedTicket {
  pnr: string;
  trainNo: string;
  trainName: string;
  fromCode: string;
  fromName: string;
  toCode: string;
  toName: string;
  departureTime: string;
  arrivalTime: string;
  date: string;
  travelClass: TravelClass;
  quota: QuotaCode;
  concessionActive: boolean;
  passengers: Array<{
    name: string;
    age: number;
    gender: "M" | "F" | "O";
    role: "Primary (Divyangjan)" | "Companion (Escort)";
    coach: string;
    berthNo: number;
    berthType: string;
  }>;
  fare: FareBreakdown;
  bookedAt: string;
}
