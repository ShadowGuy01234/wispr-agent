# 07. AI Coding Agent Build Guide & Verification Playbook

Use this document as the master execution blueprint when building **Saarthi** from scratch. Follow the phases in exact order so each layer is verified before building the next.

---

## 1. Non-Negotiable Engineering Rules
1. **Zero-Key Boot Guarantee:** Running `docker compose up --build` with **no `.env` file** must start the app on `http://localhost:3000` and allow a full booking end-to-end without a single error.
2. **TypeScript Everywhere:** Strict TypeScript in `shared/`, `server/`, and `client/`. No `any` leaks on the `AgentActionPlan` contract.
3. **One Shared Action Contract:** Both `localPlanner.ts` and `server/routes/agent.ts` (Groq) must output the exact same `AgentActionPlan` interface.
4. **Policy Guard Always Wins:** Never let Groq (or local code) bypass `policyGuard.ts` for quota changes, Tatkal/Vande Bharat rules, low confidence, or payment silence.
5. **Strict Privacy Boundary:** `LocalPassengerVault` stays in browser `localStorage` only. Never send the full 11-digit disability ID or companion ID details to `/api/agent`. Never hardcode numeric Aadhaar digits anywhere in the codebase.
6. **Human, Natural Hinglish Copy:** Keep spoken text warm, short, and clear. Avoid robotic jargon and avoid em dashes in UI and spoken strings.
7. **IRCTC Asset Integration:** Place user-provided IRCTC supporting screenshots/assets inside `client/public/irctc-assets/` and use them to accurately style `IrctcHomeScreen`, `IrctcPopupModal`, `IrctcSearchScreen`, `IrctcTrainListScreen`, `IrctcPassengerScreen`, `IrctcCaptchaScreen`, and `IrctcUpiPaymentScreen`.

---

## 2. Step-by-Step Build Sequence

### Phase 1: Monorepo Scaffold & Docker Setup
- Create root `package.json`, `docker-compose.yml`, `Dockerfile`, `.env.example`, and `.gitignore`.
- Initialize `client/` (Vite + React + TypeScript + Tailwind CSS) and `server/` (Express + TypeScript + `tsx` for dev, `tsc` for build).
- Configure `client/vite.config.ts` to proxy `/api` to `http://localhost:3000` during local development and resolve `@shared/*` cleanly.
- Verify `npm run build --prefix client` and `npm run build --prefix server` compile cleanly.

### Phase 2: Shared Contracts & Seeded Railway Data
- Implement `shared/types.ts` (exact interfaces from Doc 02).
- Implement `shared/railwayData.ts` (all 13 stations with Hindi/Hinglish/Bhojpuri aliases + all 11 multi-stop trains covering Gorakhpur, Lucknow, Kanpur, Delhi, Mumbai).
- Implement `shared/fareRules.ts` (authentic 75%/50% Divyangjan + escort fare calculator, GST/surcharges, and Tatkal/Vande Bharat eligibility checks).

### Phase 3: Zero-Key Hinglish Engine & Policy Guard
- Implement `client/src/engine/normalizer.ts` (Devanagari + Hinglish numbers, relative dates, classes, quotas).
- Implement `client/src/engine/fuzzyMatch.ts` (Indian phonetic folding + Levenshtein distance + ambiguity threshold).
- Implement `client/src/engine/parser.ts` (self-correction splitter on `wait no` / `nahi` / `matlab` / `I mean` + slot merger + global commands + affirmative/negative classifier).
- Implement `client/src/engine/captcha.ts` (6-char generator + phonetic read-aloud + phonetic word-to-letter verifier).
- Implement `client/src/engine/localPlanner.ts` (complete finite state machine returning `AgentActionPlan`).
- Implement `client/src/engine/policyGuard.ts` (low-confidence 3-strike gate, noise warning, quota consent lock, Divyangjan guardrail, payment silence lock).
- **Gate Check:** Write and run a quick unit test script verifying 10 tricky Hinglish inputs (including the Chauri Chaura self-correction sentence, `"teen AC pachees November"`, `"Lucknow se Mumbai"`, and `"Vande Bharat disability"`).

### Phase 4: Express Server + AssemblyAI v3 + Groq Structured Outputs
- Build `server/index.ts` serving `client/dist` on port `3000` + JSON body parsing.
- Build `server/routes/status.ts` (`GET /api/status`).
- Build `server/routes/sttToken.ts` (`GET /api/stt-token` calling `GET https://streaming.assemblyai.com/v3/token?expires_in_seconds=60`).
- Build `server/schema/actionPlanSchema.ts` and `server/routes/agent.ts` (`POST /api/agent` calling Groq `openai/gpt-oss-20b` with `response_format: { type: "json_schema", json_schema: { name: "saarthi_action_plan", strict: true, schema } }`).
- **Gate Check:** Verify server boots with zero `.env` variables and returns `{ sttAvailable: false, agentAvailable: false, defaultSttMode: "web-speech", defaultAgentMode: "local" }`.

### Phase 5: Audio Engine, Earcons & Dual-Mode Voice Hook
- Create `client/public/pcm-processor.js` (`AudioWorkletProcessor` emitting 16kHz Int16 PCM + RMS frame level).
- Implement `client/src/audio/earcons.ts`, `client/src/audio/noiseMonitor.ts`, and `client/src/audio/assemblyStream.ts`.
- Implement `client/src/hooks/useVoice.ts` supporting seamless toggle between AssemblyAI v3 Streaming and Browser Web Speech API, synchronous `speechSynthesis.cancel()` barge-in, Spacebar hold-to-talk, and speech-rate control (`1.0` / `0.78`).
- Implement `client/src/hooks/useInactivity.ts` (60s check-in + 3m local draft save) and `client/src/hooks/useVault.ts`.

### Phase 6: Mock IRCTC Phone UI, Action Runner & Demo Lab
- Implement `client/src/hooks/useActionRunner.ts` executing `AgentStep[]` every 600ms with visual field highlights and live trace logging.
- Build `PhoneFrame.tsx` + all 8 screens in `client/src/components/irctc/` styled using the user's supporting IRCTC images.
- Build `SaarthiOverlay.tsx` (bottom 40% hold-to-talk, 24px+ `aria-live` captions, waveform, typed fallback, complete hide on `PAYMENT`).
- Build `DemoLabPanel.tsx` (Demo Mode text input, quick-test chips, Engine Status pill, Live Agent Trace, scenario toggles, Blindfold Mode, Before Saarthi Mock TalkBack toggle).
- Add PWA `manifest.webmanifest` and `sw.js`.

### Phase 7: End-to-End QA & Clean-Clone Docker Test
- Run every test in the Acceptance Matrix below.
- Verify Docker builds cleanly and starts on `http://localhost:3000` with no `.env`.

---

## 3. Acceptance Test Matrix (Must Pass 100% Before Submission)

| # | Test Scenario | Expected Outcome |
| :--- | :--- | :--- |
| 1 | Fresh clone, no `.env`, `docker compose up --build` | Boots cleanly on `:3000` in Local Zero-Key Mode. |
| 2 | Click Cloud Mode toggle with no keys in `.env` | Shows clean `"API key not set in .env"` notice; never crashes. |
| 3 | Golden sentence (voice & Demo Mode): *"Book 3rd AC disability ticket on Chauri Chaura from Gorakhpur to Kanpur for Nov 24, wait no, Nov 25, add Saksham"* | Closes popup, sets date `2026-11-25`, finds `15004`, checks `HP` seats, reads back 1-sentence Hinglish summary. |
| 4 | Hinglish test: *"Lucknow se Mumbai teen AC pachees November"* | Matches Kushinagar/Pushpak/GKP-LTT via city-group routing, sets `3A` and `25 Nov`. |
| 5 | 0-seat fallback toggle (`HP Seats = 0`) | Pauses on `QUOTA_FALLBACK`, asks for explicit yes, only switches to `GN` (with 75% concession active) after `"Haan"`. |
| 6 | Passenger autofill privacy | Displays & speaks only last 4 digits (`XXXXXXX4821`); network tab shows zero full IDs sent to `/api/agent`. |
| 7 | Phonetic CAPTCHA | Displays 6 chars, speaks `"A for Apple..."`, verifies user repeat (both raw letters and phonetic words). |
| 8 | Payment screen silence | `SaarthiOverlay` slides completely off-screen, mic stops, `speechSynthesis` cancels, Spacebar disabled, fingerprint button generates PNR + Lower/Middle berths. |
| 9 | Barge-in interruption | Pressing talk pad / Spacebar mid-sentence stops TTS instantly with zero audio bleed. |
| 10 | Divyangjan guardrail | Asking for `"Vande Bharat disability"` or `"Tatkal disability"` explains concession is unavailable and does not proceed blindly. |
| 11 | 3-strike noise & confidence recovery | Strike 1 asks repeat (+ noise hint if RMS high); Strike 2 asks 1 field at a time; Strike 3 opens typed fallback. |
| 12 | Global commands | `repeat`, `go back`, `start over`, `slower`, `help` (+ Hindi equivalents) work on every non-payment screen. |
| 13 | Inactivity timers | 60s prompts `"Kya aap wahan hain?"`; 180s saves draft to `localStorage` and pauses. |
| 14 | Accessibility audit | Every Saarthi button has `aria-label`, captions use `aria-live="polite"` at >= 24px, keyboard navigation works cleanly, Blindfold Mode allows eyes-free booking. |
| 15 | Optional Cloud Keys test | Adding `ASSEMBLYAI_API_KEY` and `GROQ_API_KEY` to `.env` activates real-time streaming STT and Groq strict JSON planning; revoking/breaking a key falls back cleanly to Local Mode. |
