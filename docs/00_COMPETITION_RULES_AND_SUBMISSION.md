# 00. Competition Rules & Submission Guide

## 1. Hackathon Brief & Core Theme
- **Brief:** "The main task in your product is done by speaking. Think of something people in India do today by typing, tapping or filling forms, and make it work by voice."
- **Product:** **Saarthi**, a voice-first train ticket booking assistant for blind and low-vision travelers in India, demonstrated through an interactive web prototype containing a mock Android IRCTC app and Saarthi's accessible voice overlay.
- **Submission Window:** Single submission only, due **30 Nov, 11:59 PM**.
- **Scope Rule:** Build a genuinely working prototype, not a static deck or full production IRCTC integration. Do not connect to live IRCTC or real payment gateways.

---

## 2. Mandatory Deliverables (3 Required + 1 Optional)

### Deliverable 1: Public GitHub Repository (Gatekeeper Check)
Judges start the app directly from the GitHub repo. If it fails to boot cleanly, the submission cannot advance.
- [ ] Repository visibility is set to **Public**.
- [ ] Root includes a working `docker-compose.yml` and `Dockerfile` that start the entire app with a single command (`docker compose up --build`).
- [ ] Exposes the application on port `3000` (`ports: - "3000:3000"`). Opening `http://localhost:3000` must render the Saarthi web application immediately (never a default Nginx/server page or blank screen).
- [ ] **Zero-Key Startup Requirement:** Must boot and complete a full end-to-end booking flow with **zero secret API keys** and **no `.env` file present**. Judges will not enter keys for you.
- [ ] Includes `.env.example` with empty placeholder values (`PORT=3000`, `ASSEMBLYAI_API_KEY=`, `GROQ_API_KEY=`, `GROQ_MODEL=openai/gpt-oss-20b`).
- [ ] If a user clicks to enable Cloud AI or AssemblyAI mode without keys set, the UI must show a clear `"API key not set in .env - using Local Mode"` notice instead of throwing errors.
- [ ] **Original Code Threshold:** Contains substantial original code written during the hackathon (far exceeding the 300-line minimum: Hinglish parser, fuzzy matcher, state machine, policy guard, mock IRCTC screens, Web Audio earcons, Express + AssemblyAI + Groq backend).

### Deliverable 2: Demo Video on YouTube (<= 3 Minutes)
- **Visibility:** Public or Unlisted.
- **Hard Length Cap:** 3 minutes or less (target 2:30 to 2:45).
- **Recommended Storyboard:**
  1. **0:00 - 0:25 (The Problem):** Show the cluttered mock IRCTC screen with "Before Saarthi (Mock TalkBack)" enabled (`"Unlabeled button..."`) to convey the 20-minute friction, app-switching timeouts, and privacy loss.
  2. **0:25 - 1:30 (Live Voice Golden Flow):** Hold the talk bar / Spacebar and speak naturally: *"Book a 3rd AC disability ticket on the Chauri Chaura Express from Gorakhpur to Kanpur for November 24th, wait no, make it November 25th, and add Saksham as my companion."* Show TalkBack pausing, live captions, popup auto-dismissal, date correction to 25 Nov, seat search, and single-sentence Hinglish read-back.
  3. **1:30 - 2:05 (Guardrails, Vault & Silent Payment):** Show the 0-seat Divyangjan fallback asking for an explicit `"haan"` before switching to General (keeping 75% concession active), masked disability ID autofill (last 4 digits only), phonetic CAPTCHA confirmation, and Saarthi visibly sliding off-screen with mic/speech muted for the fingerprint UPI handoff, ending on the confirmed PNR with Lower/Middle berths.
  4. **2:05 - 2:35 (Demo Mode, Noise Recovery & Zero-Key Proof):** Type a Hinglish prompt (`"teen AC, pachees November"`) in Demo Mode, trigger a low-confidence noise error or Vande Bharat guardrail, and briefly show `docker compose up` booting on `localhost:3000` with zero API keys.

### Deliverable 3: Pitch Deck (Text-Selectable PDF)
Judges explicitly read the **words** in the PDF, not just screenshots. Export as a clean, text-selectable PDF (never rasterized image slides) covering these 4 mandatory sections:
1. **Problem & Solution:** Blind commuters in India spend ~20 minutes swiping unlabeled IRCTC menus, lose form progress when switching apps to copy 11-digit disability IDs or companion IDs, and often pay cyber-cafe operators Rs. 50 to 100 or hand their phones to strangers. Saarthi turns the entire trip into a single spoken sentence (<90s) with on-device masked ID autofill and a silent UPI fingerprint handoff.
2. **Who It Is For & Market Size:** 5 to 8 million blind and low-vision people across India (aligned with national blindness and severe visual impairment estimates), focused initially on visually impaired students, exam candidates, job seekers, and daily rail commuters aged 16 to 50 using mid-range Android phones with earphones.
3. **What It Depends On (and Fallbacks):**
   - *Speech-to-Text:* Browser Web Speech API (zero-key prototype default) and AssemblyAI v3 Streaming (`assemblyai-stt-3-7-realtime-agent` for Hinglish code-switching). *Fallback if costly/unavailable:* Open-source self-hosted AI4Bharat Indic-Transcribe / IndicConformer or Vosk Hindi, plus deterministic typed/single-tap fallback.
   - *Agentic Reasoning:* Groq Structured Outputs (`openai/gpt-oss-20b` / `openai/gpt-oss-120b`). *Fallback if costly/unavailable:* Built-in deterministic TypeScript Hinglish parser + fuzzy matcher + finite state machine (0 API cost, <10ms latency, already ships inside the prototype).
   - *Production IRCTC Automation (Finale/Full App):* Android Accessibility Service + lightweight on-screen OCR fallback for unlabeled buttons. *Risk mitigation:* Modular screen selectors and read-back confirmation before any irreversible action.
4. **Launch Plan:** Start hyper-local rather than broad paid ads. Partner with university disability cells (starting across UP and Delhi NCR campuses), blind hostels, and NGOs such as National Association for the Blind (NAB) and Saksham Trust. Run assisted onboarding camps before major competitive exam seasons (SSC, UPSC, university entrance exams) and grow through visually impaired student WhatsApp/Telegram communities.

### Deliverable 4: Live Link (Optional Bonus)
- Deploy to a platform with automatic HTTPS (e.g., Render, Railway, or Fly.io for the unified Node+Express Docker container).
- **Important:** Browser microphone access (`getUserMedia` and Web Speech API) requires a secure context (`https://` or `http://localhost`). HTTPS ensures judges can test live voice directly on the hosted link.

---

## 3. Pre-Submission Verification Checklist (Run Before Submitting)
1. Clone your public GitHub repository into a brand-new empty directory on your machine.
2. Confirm there is **no `.env` file** inside that fresh clone.
3. Run `docker compose up --build`.
4. Open `http://localhost:3000` in an Incognito browser window.
5. Verify the app loads in `Local Mode (Zero-Key)` with no console crashes.
6. Complete one full booking end-to-end using **Demo Mode** (no mic) and one using **Voice** (with mic).
7. Verify the PDF pitch deck allows selecting and copying every paragraph of text.
8. Verify the YouTube demo video is under 3:00 and plays cleanly in an Incognito browser.
