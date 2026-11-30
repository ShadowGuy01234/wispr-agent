# 03. Feature Guide: Mock IRCTC UI, Saarthi Overlay & Accessibility

## 1. Website Workspace Layout (Desktop & Mobile Responsive)
- **Desktop (>= 1024px):** Clean two-column layout on a calm dark-slate studio canvas:
  - **Left / Center Stage (~55%):** Realistic Android smartphone frame (`390px x 820px` scaled cleanly to viewport height) displaying the mock IRCTC app on the top 60% and Saarthi's accessible voice overlay on the bottom 40%.
  - **Right Stage (~45%):** Collapsible **Saarthi Inspector & Demo Lab** panel so judges can type Demo Mode sentences, toggle scenarios, switch engines, and watch the live Agent Action Trace side by side.
- **Mobile (< 1024px):** Renders the phone experience full-screen as an installable PWA, with a floating top-right `Demo Lab` button opening the Inspector as a slide-up drawer.

---

## 2. Visual Contrast Philosophy
To make the product story instantly obvious without a single word of explanation:
- **Mock IRCTC Area (Upper 60%):** Deliberately recreates the visual density of IRCTC Rail Connect (deep railway blue `#1C3C6B`, saffron/orange `#F37021` accents, dense form fields, tiny checkboxes, cluttered banner alerts, and modal popups). Drop user-supplied supporting IRCTC screenshots/icons into `client/public/irctc-assets/` to match real visual cues, icons, and layout structure.
- **Saarthi Voice Overlay (Lower 40%):** Ultra-clean, high-contrast minimalist design (`#0F172A` surface with crisp `#FFFFFF` and warm amber `#FBBF24` accents, WCAG AAA contrast >= 7:1), minimum **24px** font size for active spoken text and trip summary chips, zero visual clutter.

---

## 3. Screen-by-Screen Mock IRCTC Flow

### Screen 1: `HOME` + `IrctcPopupModal`
- Renders IRCTC header (`IRCTC Rail Connect`), quick icon grid (`Train`, `Flights`, `Bus`, `Hotels`), and an obstructive modal popup (`"Alert: Important Notice for Passengers..."`) covering the screen on boot.
- **Before Saarthi (Mock TalkBack Toggle):** When enabled in Demo Lab, tapping any IRCTC button reads `"Unlabeled button, double tap to activate"` via `speechSynthesis` to show why blind users get stuck.
- **When Saarthi runs `DISMISS_POPUP`:** Highlights the popup's OK button in amber, animates a pulse, and closes it automatically.

### Screen 2: `SEARCH`
- Fields: `From` station box, `To` station box, `Departure Date`, `Class` (`All Classes` / `3A` / `SL` etc.), `Quota` (`DIVYANGJAN (HP)` / `GENERAL (GN)` / `TATKAL (TQ)`), and `Search Trains` button.
- **When Saarthi runs `FILL_SEARCH`:** Animates each slot populating sequentially with a bright focus ring (`GKP -> CNB`, `25 Nov`, `3A`, `DIVYANGJAN`).

### Screen 3: `TRAIN_LIST` (`CONFIRM_TRIP` / `QUOTA_FALLBACK`)
- Lists all seeded trains matching the route/city group with departure/arrival times, duration, and clickable class cards (`SL`, `3E`, `3A`, `2A`, `1A`).
- Shows realistic seat status badges:
  - `AVAILABLE-0004` in green when `hpSeatsAvailable = 4`.
  - `NOT AVAILABLE` in red when `hpSeatsAvailable = 0` (toggled in Demo Lab), triggering `QUOTA_FALLBACK` where Saarthi highlights the `GENERAL` quota pill (`Concession Active: 75%`) and pauses until the user explicitly confirms `"Haan"` / `"Yes"`.

### Screen 4: `PASSENGER` (Local Vault Autofill)
- Displays passenger card (`Anurag` or profile name), railway disability concession ID box, companion card (`Saksham`), and itemized concession fare preview.
- **Masking Rule:** The 11-digit disability ID renders masked as `XXXXXXX4821` (last 4 digits only) with an optional eye icon (off by default). Saarthi only ever speaks the last 4 digits.
- **Badge:** Subtle green `"Filled locally from on-device vault"` pill showing zero app switching and zero cloud exposure.

### Screen 5: `CAPTCHA`
- Renders a 6-character high-contrast alphanumeric CAPTCHA (e.g., `A 7 K 4 M 9`) styled like IRCTC's distorted verification box, plus a clean large-text phonetic readout inside Saarthi (`"A for Apple, 7, K for Kite..."`).
- Shows live recognized characters as the user speaks them back and confirms before calling `HANDOFF_UPI_PAYMENT`.

### Screen 6: `PAYMENT` (Silent UPI Fingerprint Handoff)
- **Critical Behavior:** The moment `currentScreen === "PAYMENT"`, `SaarthiOverlay` smoothly slides down and disappears completely, leaving a subtle top banner: `"Saarthi paused for banking security (mic & speech off)"`.
- Displays a realistic mock UPI screen (`Total Payable: Rs. 485` with 75% Divyangjan concession applied) and a massive, centered **Pay with Fingerprint** button (`min-h-[88px]`, accessible `aria-label`).
- Clicking/tapping simulates a 1.2s biometric scan animation (no real gateway, no financial inputs) and advances to `TICKET`.

### Screen 7: `TICKET` (Confirmed PNR)
- Generates a mock 10-digit PNR (e.g., `2418905312`), train name/number, boarding & destination stations, date/time, coach, and realistic Divyangjan berths (`B3 / 17 - Lower`, `B3 / 18 - Middle`).
- Displays itemized fare breakdown (Base Fare, 75% Divyangjan Concession savings, Reservation + Superfast + GST, Final Paid).
- Re-enables Saarthi overlay so the user can hear the ticket summary read aloud or say `"Start over"`.

---

## 4. Saarthi Overlay Specifications (`SaarthiOverlay.tsx`)
- **Geometry:** Occupies the bottom 40% of the phone frame on all screens except `PAYMENT`.
- **Top Strip (Trip Summary Chips):** Compact high-contrast chips showing filled slots (`GKP -> CNB`, `25 Nov`, `3A`, `HP`, `+Saksham`) at >= 18px-20px.
- **Caption Stage:** Dedicated `aria-live="polite"` region showing every spoken Saarthi sentence in **>= 24px** bold high-contrast text, plus live interim speech transcript as the user talks.
- **Hold-to-Talk Surface:** Full-width tactile button (`min-height: 110px`) supporting:
  - Mouse (`onPointerDown` / `onPointerUp`)
  - Touch (`touch-action: none` to prevent scroll hijack)
  - Keyboard (`Spacebar` hold-to-talk when focus is not inside a text box, plus `Enter` toggle fallback for TalkBack double-tap users)
- **Live Indicators:** Animated pulsing mic ring + ambient noise level bar driven by the real Web Audio RMS monitor.
- **Typed Fallback Drawer:** Automatically surfaces inside the overlay if mic permission is denied, browser lacks SpeechRecognition, or after 3 consecutive recognition failures.

---

## 5. Accessibility, TalkBack & PWA Requirements
- Every interactive control must have a descriptive `aria-label` (never icon-only unlabeled buttons inside Saarthi's UI).
- Maintain strict logical DOM focus order (`Header -> Active Screen Summary -> Live Captions -> Hold-to-Talk Button`).
- Every assistant utterance must appear visually in the caption box at the exact same time it is spoken.
- **Speech Speed Control:** Saying `"slower"` / `"dheere bolo"` reduces `speechSynthesis` rate from `1.0` to `0.78` and announces the change.
- **Blindfold Mode (Demo Lab Toggle):** Applies a dark matte blur overlay across the upper IRCTC screen while leaving the Hold-to-Talk pad active, allowing judges to test booking purely by ear and audio earcons.
- **PWA Setup:** Include `client/public/manifest.webmanifest` (`display: "standalone"`, app name `Saarthi`, icons) and `client/public/sw.js` caching core shell assets so Chrome/Android offers "Install App".

---

## 6. Inspector & Demo Lab Panel (`DemoLabPanel.tsx`)
1. **Engine Status Header:** Displays active STT (`AssemblyAI v3` or `Browser Web Speech`) and Agent (`Groq AI` or `Local Zero-Key Engine`). Attempting to toggle Cloud Mode when keys are missing displays `"Key not set in .env - staying in Local Mode"`.
2. **Demo Mode Input Box:** Text input + preset quick-fill chips (e.g., Golden Chauri Chaura prompt, Hinglish `"teen AC pachees November"`, `"Vande Bharat disability"`, `"Haan"`, `"Start over"`). Submitting passes the text directly through the **exact same** planner, Policy Guard, and Action Runner as voice.
3. **Live Agent Execution Trace:** Scrollable timestamped log showing extracted JSON slots, fuzzy match scores, Policy Guard interventions, and each executed `AgentStep`.
4. **Judge Scenario Switches:**
   - `Divyangjan Seats`: Toggle between `4 Available` and `0 Available (Triggers Fallback)`.
   - `Simulate High Station Noise`: Forces `ambientNoiseHigh = true` to demo the `"phone paas laaiye"` prompt.
   - `Simulate Low Mic Confidence`: Forces next turn confidence to `0.42` to demo the 3-strike recovery flow.
   - `Before Saarthi (Mock TalkBack)`: Enables unlabeled-button simulation on the raw IRCTC UI.
   - `Blindfold Mode`: Eyes-free demo veil.
   - `Reset Booking & Draft`: Clears `localStorage` draft and restarts from `HOME`.
