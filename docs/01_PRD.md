# 01. Product Requirements Document (PRD): Saarthi

## 1. Product Summary
**Saarthi** is a mobile-first, installable PWA prototype presented inside a desktop-friendly interactive website featuring a realistic **mock Android IRCTC phone screen** paired with a **collapsible Demo & Agent Inspector panel**. It demonstrates how blind and low-vision rail travelers in India can book Divyangjan (disability concession) train tickets hands-free through natural Hindi, English, and Hinglish speech.

---

## 2. Target Audience & Context of Use
- **Primary Users:** Blind and low-vision students, job seekers, and daily commuters across India (aged 16 to 50).
- **Scale:** Roughly 5 to 8 million blind and low-vision people in India.
- **Hardware & Environment:** Mid-range Android smartphones, wired or Bluetooth earphones (used both for privacy and TalkBack), often operating in noisy environments such as railway platforms, shared autos, and college hostels.
- **Language Profile:** Natural code-switching across Hindi, Indian English, and Hinglish, including Eastern UP and Bhojpuri-influenced pronunciations (e.g., `"teen AC"`, `"pachees November"`, `"chori chora"`, `"GKP"`).

---

## 3. Core Problem & Measured Impact Targets
### Today's Reality
- Navigating IRCTC with Android TalkBack requires swiping through dozens of unlabeled buttons and dismissing modal warning dialogs.
- Booking a Divyangjan concession ticket requires entering an 11-digit railway disability concession ID and companion details. Switching apps to read a PDF or photo often resets TalkBack focus or triggers an IRCTC session timeout.
- A 2-minute booking for a sighted user routinely takes ~20 minutes for a blind user, forcing them to hand their phone to strangers or pay cyber-cafe operators Rs. 50 to 100 per ticket.

### Impact Targets (Validation Plan with Visually Impaired Travelers)
- **Completion Rate:** >= 85% of bookings completed end-to-end without sighted assistance.
- **Speed:** Median booking time reduced from ~20 minutes to **under 90 seconds**.
- **Voice Reliability:** < 10% booking failure rate caused by background noise or misheard station/train names.

---

## 4. Golden User Journey (End-to-End Prototype Flow)
1. **Launch & Initial Trap:** The mock IRCTC app opens with a cluttered home interface and an alert popup. Saarthi's minimal high-contrast voice bar sits at the bottom 40% of the phone screen.
2. **Hold-to-Talk & Barge-In:** The user holds the large Talk Pad (or laptop Spacebar), simulating an earphone button hold. Ongoing assistant/TalkBack speech cancels immediately so the mic never hears the app.
3. **Single-Breath Natural Request + Mid-Sentence Edit:**
   - User says: *"Book a third AC disability ticket on Chauri Chaura Express from Gorakhpur to Kanpur for November 24th, wait no, make it November 25th, and add Saksham as my companion."*
   - Saarthi extracts: `from=GKP`, `to=CNB`, `date=2026-11-25` (overwriting 24th), `train=15004 (Chauri Chaura Express)`, `class=3A`, `quota=HP`, `companion=Saksham`.
4. **Automated Mock IRCTC Navigation:** Saarthi closes the IRCTC warning popup, fills the search form, triggers train search, and checks Divyangjan (`HP`) seat inventory.
5. **Quota Fallback Guardrail:**
   - Default mock inventory has `4` seats under Divyangjan (`HP`) quota.
   - If seats are `0` (toggleable in Demo Lab), Saarthi announces that Divyangjan seats are full and asks for an **explicit yes** before switching to General (`GN`) quota while keeping the 75% Divyangjan concession active. Quota is never changed silently.
6. **Single-Sentence Spoken Read-Back:**
   - If any required field is missing, Saarthi asks for **only that missing field**.
   - Once complete, Saarthi reads back the whole trip in one clear Hinglish sentence: *"Gorakhpur se Kanpur, 25 November, Chauri Chaura Express, 3rd AC, disability quota, saath mein Saksham. Sahi hai?"*
7. **On-Device Passenger Vault Autofill:**
   - Upon explicit confirmation, Saarthi opens the mock passenger screen and pulls the locally stored 11-digit railway disability ID and companion (`Saksham`) directly from `localStorage`.
   - Only the **last 4 digits** of the disability ID are displayed and spoken by default (`XXXXXXX4821`).
   - Sensitive local vault records never leave the browser and are never transmitted to Groq or any external API.
8. **Phonetic CAPTCHA Verification:**
   - Generates a random 6-character alphanumeric CAPTCHA.
   - Displays it in large high-contrast text and speaks it phonetically (e.g., `"A for Apple, 7, K for Kite..."`).
   - User repeats the characters; Saarthi shows what was recognized and confirms before proceeding.
9. **Silent UPI Fingerprint Handoff:**
   - On entering the mock payment screen, Saarthi's voice overlay visibly slides off-screen.
   - Microphone capture and `speechSynthesis` are completely disabled so banking/UPI security overlays are respected.
   - User taps a large, accessible **Pay with Fingerprint** button (simulated; zero real payment collection).
10. **Confirmed Mock Ticket & PNR:**
    - Generates a realistic 10-digit mock PNR, coach number, authentic Divyangjan berths (e.g., `B3 / 17 (Lower)` and `B3 / 18 (Middle)`), and itemized 75% concession fare breakdown.

---

## 5. Functional Requirements Summary
| ID | Requirement | Acceptance Criteria |
| :--- | :--- | :--- |
| FR-1 | Dual-Mode Engine | Runs 100% locally with zero API keys (Web Speech API + Local Hinglish Engine); seamlessly upgrades to AssemblyAI v3 Streaming + Groq Structured Outputs when keys exist in `.env`. |
| FR-2 | Self-Correction Parsing | Phrases like `wait no`, `nahi`, `nahi nahi`, `matlab`, `I mean`, `galti se`, `sorry` always apply the latest spoken value while preserving untouched slots. |
| FR-3 | Fuzzy Alias Matching | Supports codes (`GKP`, `CNB`, `LKO`, `NDLS`, `LTT`), Hindi/Devanagari spellings, and common mispronunciations (`chori chora`). Asks clarification if top 2 matches score closely. |
| FR-4 | Mixed-Language Numbers & Dates | Parses `teen AC`, `pachees November`, Hindi number words, ordinals, and relative dates (`kal`, `parso`). |
| FR-5 | Global Voice Commands | Supports `repeat`, `go back`, `start over`, `cancel`, `slower`, `help` plus Hindi/Hinglish equivalents across all non-payment screens. |
| FR-6 | 3-Strike Error Escalation | Never guesses when confidence `< 0.6` or intent is empty. Miss 1: *"Maaf kijiye, samajh nahi aaya, phir se boliye."* (+ noise tip if ambient RMS is high). Miss 2: one-field-at-a-time questions. Miss 3: typed input fallback. |
| FR-7 | Inactivity & Local Drafts | 60s inactivity asks *"Kya aap wahan hain?"*. 3 minutes inactivity saves draft to `localStorage` and pauses cleanly. |
| FR-8 | Demo Mode Parity | Typed Demo Mode input executes the exact same parsing, Policy Guard, and mock IRCTC Action Runner as live voice. |
| FR-9 | Divyangjan Rule Guardrails | Correctly calculates 75% (SL/3E/3A/CC/2S) and 50% (1A/2A) base-fare concession for passenger + 1 escort, and blocks Divyangjan concession on Tatkal or Vande Bharat with a clear spoken explanation. |
| FR-10 | Accessibility & PWA | Full TalkBack support, logical focus order, `aria-live="polite"`, >= 24px critical text, high contrast, installable `manifest.webmanifest` + service worker, and typed fallback if mic is denied or unsupported. |

---

## 6. Non-Functional Requirements & Guardrails
- **Latency:** Local Engine turn resolution < 25ms; animated UI step execution paced at ~550ms to 700ms per step so judges can visually track every action.
- **Privacy:** Zero real Aadhaar numbers or real personal IDs stored or transmitted anywhere in code, seed data, or API calls. Mock companion ID uses a safe local placeholder reference (`[Aadhaar Redacted]` / local ref token).
- **Resilience:** Any cloud API error (401, 429, timeout, offline) automatically falls back to Local Mode for that turn with a subtle status notice.
