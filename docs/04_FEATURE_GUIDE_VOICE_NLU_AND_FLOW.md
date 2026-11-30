# 04. Feature Guide: Voice Pipeline, Hinglish NLU & Booking State Machine

## 1. Audio Barge-In, Earcons & Real Ambient Noise Sensing

### Instant Barge-In (`useVoice.ts`)
Whenever the user presses the Hold-to-Talk pad or holds `Spacebar`:
1. Call `window.speechSynthesis.cancel()` synchronously **before** activating the microphone.
2. Play the `micOpen` earcon and trigger `navigator.vibrate?.(40)`.
3. Start the active STT stream (AssemblyAI v3 WebSocket or Browser Web Speech API).

### Web Audio Earcons (`client/src/audio/earcons.ts`)
Zero-dependency synthesized tones using `AudioContext` + `OscillatorNode` + `GainNode` (no external MP3 files required):
- `micOpen`: Short rising two-note chime (`440Hz -> 660Hz`, 90ms) + vibrate `40ms`.
- `micClose`: Soft falling tone (`520Hz -> 380Hz`, 80ms).
- `stepTick`: Subtle soft click (`800Hz`, 25ms) as each IRCTC UI step executes.
- `success`: Warm three-note chord (`523Hz -> 659Hz -> 784Hz`, 220ms) + vibrate `[60, 50, 100]`.
- `error`: Low double buzz (`220Hz`, two 90ms pulses) + vibrate `[80, 60, 80]`.

### Live RMS Ambient Noise Monitor (`client/src/audio/noiseMonitor.ts`)
- Connects the mic `MediaStream` to an `AnalyserNode` (`fftSize = 512`).
- Computes root-mean-square (RMS) energy over short frames during listening.
- Flags `ambientNoiseHigh = true` when background noise floor stays above threshold (`rms > 0.12`) while recognition confidence drops below `0.6`.
- When triggered, Saarthi responds: *"Aas-paas shor zyada hai, phone thoda paas laakar phir se boliye."*

---

## 2. Zero-Key Hinglish & Eastern UP/Bhojpuri NLU Pipeline

### Stage A: Dual-Script Normalizer (`client/src/engine/normalizer.ts`)
Converts Devanagari, Romanized Hinglish, and railway slang into a normalized lowercase ASCII token stream:
- **Hindi/Devanagari Number Map:**
  - `ek`/`एक` -> `1`, `do`/`दो` -> `2`, `teen`/`तीन` -> `3`, ... up to `iktees`/`इकतीस` -> `31`.
  - Crucial examples: `pachees`/`पच्चीस` -> `25`, `chaubees`/`चौबीस` -> `24`, `chhabbees`/`छब्बीस` -> `26`.
- **Months & Relative Dates:**
  - `jan`..`dec`, `navambar`/`नवंबर` -> `november`, `disambar`/`दिसंबर` -> `december`.
  - Relative words resolved against system clock: `aaj`/`today`, `kal`/`tomorrow`, `parso`/`day after tomorrow`.
- **Class Shorthand:**
  - `teen ac`, `3rd ac`, `third ac`, `3 ac`, `तीन एसी`, `3a` -> `3A`.
  - `do ac`, `second ac`, `2nd ac`, `2a` -> `2A`.
  - `first ac`, `1st ac`, `1a` -> `1A`.
  - `3e`, `third ac economy`, `3 ac economy` -> `3E`.
  - `sleeper`, `sl`, `स्लीपर` -> `SL`.
  - `chair car`, `cc`, `ac chair` -> `CC`.
  - `executive`, `ec` -> `EC`.
  - `second sitting`, `2s`, `general sitting` -> `2S`.
- **Quota Shorthand:**
  - `disability`, `divyang`, `divyangjan`, `handicapped`, `viklang`, `concession`, `hp` -> `HP`.
  - `general`, `gn`, `samanya` -> `GN`.
  - `tatkal`, `tq`, `urgent` -> `TQ`.

### Stage B: Mid-Sentence Self-Correction Splitter (`client/src/engine/parser.ts`)
Splits normalized input on repair markers while preserving left-to-right chronology:
- **Repair Markers:** `wait no`, `no wait`, `nahi nahi`, `nahi`, `matlab`, `i mean`, `galti se`, `sorry`, `actually`, `change it to`, `kar do`, `make it`.
- **Algorithm:**
  1. Split transcript into ordered clauses at every repair marker.
  2. Run `extractClauseSlots(clause)` on each clause independently.
  3. Merge left-to-right: `merged = { ...currentSlots, ...clause1Slots, ...clause2Slots }`.
  4. Result: *"for November 24th, wait no, make it November 25th, and add Saksham"* sets `date = 2026-11-24` in clause 1, then overwrites `date = 2026-11-25` and adds `companion = "Saksham"` in clause 2 without losing `from`, `to`, `train`, `class`, or `quota`.

### Stage C: Phonetic + Levenshtein Fuzzy Matcher (`client/src/engine/fuzzyMatch.ts`)
Handles Eastern UP and Bhojpuri accent quirks in STT output:
- **Phonetic Folding Function:**
  - Collapses `sh` -> `s`, `v` -> `b`, `ph` -> `f`, `au`/`ou` -> `o`, `ee` -> `i`, `oo` -> `u`, repeated letters (`rr` -> `r`).
  - Example: `"chori chora"` folds to `"cori cora"`, matching `"chauri chaura"` (`cori cora`) with distance `0`!
- **Scoring & Disambiguation:**
  - Computes normalized similarity (`0.0` to `1.0`) across all station and train aliases.
  - Accepts clear winner if `bestScore >= 0.78` and `(bestScore - secondScore) >= 0.10`.
  - If two candidates both score `>= 0.75` and within `0.10` of each other, sets `disambiguationOptions` and emits `ASK_CLARIFICATION` instead of guessing (e.g., *"Kya aap New Delhi (NDLS) jaana chahte hain ya Anand Vihar (ANVT)?"*).

---

## 3. Global Commands (Available Across All Non-Payment Screens)
| Command | English Triggers | Hindi / Hinglish Triggers | Behavior |
| :--- | :--- | :--- | :--- |
| `REPEAT` | `repeat`, `say again`, `pardon` | `dobara bolo`, `phir se bolo`, `kya bola` | Re-speaks last assistant utterance |
| `GO_BACK` | `go back`, `previous`, `back` | `peeche jao`, `wapas jao`, `pichla` | Steps back 1 IRCTC screen |
| `START_OVER` | `start over`, `reset`, `new booking` | `shuru se`, `naye sire se`, `dobara shuru` | Clears slots & returns to `HOME` |
| `CANCEL` | `cancel`, `stop`, `abort` | `band karo`, `cancel karo`, `ruko` | Cancels active flow & saves/clears state |
| `SLOWER` | `slower`, `speak slowly`, `slow down` | `dheere bolo`, `aaram se bolo`, `slow bolo` | Lowers TTS rate (`1.0 -> 0.78`) & repeats |
| `HELP` | `help`, `what can i say` | `madad`, `kya bolna hai`, `guide karo` | Gives context-aware 1-sentence guidance for current screen |

---

## 4. Booking Finite State Machine (`client/src/engine/localPlanner.ts`)

| Current Screen | Expected User Input | Resulting Steps | Next Screen |
| :--- | :--- | :--- | :--- |
| `HOME` / `SEARCH` | Trip details (partial or full) | If missing required slot (`from`, `to`, `date`, `travelClass`): `SPEAK_ONLY` asking for only that 1 slot. If complete: `DISMISS_POPUP` (if open) -> `FILL_SEARCH` -> `SEARCH_TRAINS` -> `SELECT_TRAIN_CLASS` -> check seats -> either `REQUEST_QUOTA_FALLBACK` or `ASK_CONFIRMATION`. | `QUOTA_FALLBACK` or `CONFIRM_TRIP` |
| `QUOTA_FALLBACK` | Explicit Yes (`haan`, `yes`, `theek hai`, `ok`) or No (`nahi`, `no`) | On Yes: `APPLY_QUOTA_CHANGE` (`quota="GN"`, `concessionActive=true`) -> `ASK_CONFIRMATION`. On No: stay on `TRAIN_LIST` and ask for alternate date/train. | `CONFIRM_TRIP` or `TRAIN_LIST` |
| `CONFIRM_TRIP` | Explicit Yes OR mid-flow correction (e.g., *"nahi, sleeper kar do"*) | On Correction: update slot, re-search if needed, re-confirm. On Yes: `OPEN_PASSENGER_SCREEN` -> `AUTOFILL_PASSENGER_VAULT` -> `GENERATE_CAPTCHA`. | `CAPTCHA` |
| `CAPTCHA` | Spoken 6-char code OR `repeat` | Displays recognized code. If exact match (case-insensitive, mapping phonetic words like `"Apple"` -> `"A"`): `VERIFY_CAPTCHA` -> `HANDOFF_UPI_PAYMENT`. If mismatch: announce recognized text and ask to retry. | `PAYMENT` (or stay on `CAPTCHA`) |
| `PAYMENT` | **Voice Disabled** (Touch/Click `Pay with Fingerprint` only) | Simulates biometric check -> generates mock PNR & Divyangjan berths. | `TICKET` |
| `TICKET` | `repeat` or `start over` | Reads PNR/berths again or resets flow. | `TICKET` or `HOME` |

---

## 5. Error Recovery & Inactivity Policies

### 3-Strike Recognition Escalation
- **Strike 1 (`failureCount === 1`):** Never guess. Speak `"Maaf kijiye, samajh nahi aaya, phir se boliye."` (Add `"Aas-paas shor zyada hai, phone paas laaiye"` if RMS noise is high.)
- **Strike 2 (`failureCount === 2`):** Switch from open-ended prompt to a simple single-field question (e.g., `"Sirf itna batayiye, aapko kahan se baithna hai? Jaise Gorakhpur ya Lucknow."`).
- **Strike 3 (`failureCount >= 3`):** Emit `OPEN_TYPED_FALLBACK` and speak `"Lagta hai awaaz saaf nahi aa rahi. Maine neeche type karne ka box khol diya hai, aap wahan likh sakte hain ya dobara mic daba kar bol sakte hain."`
- Any successful recognized turn resets `failureCount` to `0`.

### Inactivity Timers (`client/src/hooks/useInactivity.ts`)
- Active whenever `currentScreen` is not `HOME` (empty) and not `PAYMENT` or `TICKET`.
- **60 seconds of inactivity:** Speaks `"Kya aap wahan hain? Aage badhne ke liye mic daba kar boliye."`
- **180 seconds (3 minutes) of inactivity:** Persists `{ slots, currentScreen, timestamp }` to `localStorage` under `saarthi_saved_draft_v1`, speaks `"Aapka draft phone mein save kar diya gaya hai. Jab aap taiyaar hon, mic daba kar yahin se shuru kar sakte hain."`, and pauses timers.

---

## 6. Phonetic CAPTCHA Map (`client/src/engine/captcha.ts`)
- Uses unambiguous characters only (excludes confusing characters `0`, `O`, `1`, `I`, `l`) to be fair to voice users: `A B C D E F G H J K M N P Q R S T U V W X Y Z 2 3 4 5 6 7 8 9`.
- Maps letters to familiar Indian English phonetic anchors: `A for Apple`, `B for Ball`, `C for Cat`, `D for Dog`, `E for Elephant`, `F for Fish`, `G for Grapes`, `H for Hat`, `J for Jug`, `K for Kite`, `M for Mango`, `N for Nest`, `P for Parrot`, `Q for Queen`, `R for Rose`, `S for Sun`, `T for Tiger`, `U for Umbrella`, `V for Van`, `W for Watch`, `X for X-ray`, `Y for Yak`, `Z for Zebra`.
- During user verification, normalize spoken phonetic words back to their initial letter (so saying `"A for Apple, 7, K for Kite"` cleanly parses to `A7K`).
