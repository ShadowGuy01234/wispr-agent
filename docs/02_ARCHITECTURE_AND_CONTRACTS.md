# 02. System Architecture & Shared TypeScript Contracts

## 1. High-Level Architecture

```text
+-------------------------------------------------------------------------+
|                    BROWSER (React + Vite + Tailwind + TS PWA)           |
|                                                                         |
|  +-------------------------------+   +-------------------------------+  |
|  |   Mock Android Phone Frame    |   |   Inspector & Demo Lab Panel  |  |
|  |  - Mock IRCTC App Screens     |   |  - Engine Mode Badge & Toggle |  |
|  |  - Saarthi Bottom 40% Overlay |   |  - Typed Demo Mode Input      |  |
|  |  - Earcons + RMS Noise Meter  |   |  - Live Agent Step Trace      |  |
|  |  - LocalStorage Vault (PII)   |   |  - Scenarios & Blindfold Mode |  |
|  +---------------+---------------+   +---------------+---------------+  |
|                  |                                   |                  |
|                  +-----------------+-----------------+                  |
|                                    v                                    |
|  +-------------------------------------------------------------------+  |
|  |              Voice & Turn Orchestrator (Client)                   |  |
|  |  STT: AssemblyAI v3 WS (if key)  OR  Browser Web Speech API       |  |
|  |  Brain: POST /api/agent (Groq)   OR  Local Hinglish TS Engine     |  |
|  +---------------------------------+---------------------------------+  |
|                                    v                                    |
|  +-------------------------------------------------------------------+  |
|  |      Local Policy Guard (Hard Safety Rules, Overrides LLM)        |  |
|  +---------------------------------+---------------------------------+  |
|                                    v                                    |
|  +-------------------------------------------------------------------+  |
|  |   Animated Action Runner (600ms step queue -> Mock IRCTC UI)      |  |
|  +-------------------------------------------------------------------+  |
+------------------------------------+------------------------------------+
                                     | HTTP / WS (Same origin :3000)
                                     v
+-------------------------------------------------------------------------+
|              UNIFIED NODE.JS + EXPRESS + TS SERVER (:3000)              |
|  - Serves built React PWA static assets from client/dist/               |
|  - GET  /api/status     -> Active STT & Agent modes (zero-key safe)     |
|  - GET  /api/stt-token  -> Mints 60s AssemblyAI v3 temporary token      |
|  - POST /api/agent      -> Calls Groq Structured Outputs (strict: true) |
+-------------------------------------------------------------------------+
```

---

## 2. Repository Folder Structure

```text
saarthi/
├── docker-compose.yml
├── Dockerfile
├── .env.example
├── .gitignore
├── package.json
├── README.md
├── docs/                                # Specification & agent build guides
├── shared/
│   ├── types.ts                         # Shared TS interfaces & ActionPlan contract
│   ├── railwayData.ts                   # Seeded stations, aliases, 11 multi-stop trains
│   └── fareRules.ts                     # Authentic Indian Railways Divyangjan fare math
├── server/
│   ├── package.json
│   ├── tsconfig.json
│   ├── index.ts                         # Express entry point on PORT (default 3000)
│   ├── routes/
│   │   ├── status.ts                    # GET /api/status
│   │   ├── sttToken.ts                  # GET /api/stt-token (AssemblyAI v3)
│   │   └── agent.ts                     # POST /api/agent (Groq strict JSON)
│   └── schema/
│       └── actionPlanSchema.ts          # Groq strict:true JSON Schema
└── client/
    ├── package.json
    ├── tsconfig.json
    ├── vite.config.ts
    ├── tailwind.config.ts
    ├── index.html
    ├── public/
    │   ├── irctc-assets/                # User-provided IRCTC supporting images
    │   ├── pcm-processor.js             # AudioWorklet for 16kHz mono PCM streaming
    │   ├── manifest.webmanifest         # Installable PWA manifest
    │   └── sw.js                        # Offline shell service worker
    └── src/
        ├── main.tsx
        ├── App.tsx                      # Split desktop layout + state orchestrator
        ├── engine/
        │   ├── normalizer.ts            # Hinglish/Devanagari numbers, dates, classes
        │   ├── fuzzyMatch.ts            # Phonetic folding + Levenshtein matcher
        │   ├── parser.ts                # Self-correction splitter + slot extractor
        │   ├── localPlanner.ts          # Zero-key deterministic state machine planner
        │   ├── policyGuard.ts           # Safety firewall (runs on both Local & Groq)
        │   └── captcha.ts               # 6-char generator + phonetic read-aloud map
        ├── audio/
        │   ├── earcons.ts               # Web Audio API chimes + navigator.vibrate
        │   ├── noiseMonitor.ts          # Live mic RMS ambient noise tracker
        │   └── assemblyStream.ts        # AssemblyAI v3 WS client + PCM streamer
        ├── hooks/
        │   ├── useVoice.ts              # Unified AssemblyAI / Web Speech + TTS barge-in
        │   ├── useActionRunner.ts       # 600ms step queue animating mock IRCTC UI
        │   ├── useInactivity.ts         # 60s check-in & 3m localStorage draft pause
        │   └── useVault.ts              # LocalStorage passenger profile & drafts
        └── components/
            ├── PhoneFrame.tsx           # Android device bezel + status bar + Blindfold mask
            ├── SaarthiOverlay.tsx       # Bottom 40% hold-to-talk + 24px captions + waveform
            ├── DemoLabPanel.tsx         # Demo Mode input, engine status, trace log, toggles
            └── irctc/
                ├── IrctcHeader.tsx
                ├── IrctcPopupModal.tsx
                ├── IrctcHomeScreen.tsx
                ├── IrctcSearchScreen.tsx
                ├── IrctcTrainListScreen.tsx
                ├── IrctcPassengerScreen.tsx
                ├── IrctcCaptchaScreen.tsx
                ├── IrctcUpiPaymentScreen.tsx
                └── IrctcTicketScreen.tsx
```

---

## 3. Shared TypeScript Contracts (`shared/types.ts`)

Both the Local Hinglish Engine and the Groq Cloud Agent **must** emit `AgentActionPlan`. The UI Action Runner only consumes this contract.

```ts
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
  agentAvailable: boolean;       // true if GROQ_API_KEY is present
  defaultSttMode: "assemblyai" | "web-speech";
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
```

---

## 4. Local Policy Guard Rules (Non-Negotiable Overrides)
`client/src/engine/policyGuard.ts` runs on **every** `AgentActionPlan` (whether from Local Mode or Groq) before the Action Runner executes a single step:

1. **Low Confidence / Noise Gate:** If `confidence < 0.6` (excluding Demo Mode typed input, which sets `confidence = 1.0`) or transcript is blank, strip all UI mutation steps, increment `failureCount`, and apply 3-strike recovery. If `ambientNoiseHigh` is true, prepend *"Aas-paas shor zyada hai, phone thoda paas laaiye."*
2. **Quota Change Consent Lock:** If `steps` contains `APPLY_QUOTA_CHANGE` and `state.quotaChangeConfirmed !== true`, replace it with `REQUEST_QUOTA_FALLBACK` and force an explicit yes/no confirmation prompt.
3. **Divyangjan Eligibility Lock:** If `updatedSlots.quota === "TQ"` (Tatkal) or `updatedSlots.trainNo === "22549"` (Vande Bharat Express) while `concessionActive === true`, block proceeding to passenger booking and speak a clear explanation offering General quota without concession or an eligible train.
4. **Payment Silence Lock:** Whenever `HANDOFF_UPI_PAYMENT` is executed or `currentScreen === "PAYMENT"`, immediately detach voice recognition, cancel `speechSynthesis`, slide `SaarthiOverlay` off-screen, and ignore Spacebar talk triggers until payment completes or cancels.
5. **Privacy Firewall:** `AgentTurnRequest` structurally excludes `LocalPassengerVault`. Full 11-digit disability IDs and companion ID references exist exclusively in browser `localStorage` and are only read during the local `AUTOFILL_PASSENGER_VAULT` action.
