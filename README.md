# Saarthi — Voice-First Accessible Rail Booking Assistant

**Saarthi** is an interactive prototype demonstrating how blind and low-vision travelers in India can book Divyangjan (disability concession) train tickets hands-free through natural Hindi, English, and Hinglish speech.

## Quick Start (Zero-Key Mode)

No `.env` file or API keys are required. Saarthi boots in **Local Mode (Zero-Key)** using the built-in Hinglish NLU Engine + Browser Web Speech API + Demo Mode.

### With Docker
```bash
docker compose up --build
```
Open [http://localhost:3000](http://localhost:3000).

### Local Node.js Development / Production
```bash
npm install && npm install --prefix server && npm install --prefix client
npm run build
npm start
```
Open [http://localhost:3000](http://localhost:3000).

### Optional Cloud Keys (`.env`)
Copy `.env.example` to `.env` and add optional keys:
- `ASSEMBLYAI_API_KEY` — enables real-time Hinglish streaming STT via AssemblyAI v3 (`/api/stt-token`)
- `GROQ_API_KEY` — enables Groq Structured Outputs (`openai/gpt-oss-20b`) via `/api/agent`

If keys are omitted or fail at runtime, Saarthi automatically stays in or falls back to Local Mode.

## Architecture
- `shared/` — Shared TypeScript contracts, 13 seeded Indian Railways stations with Hinglish/Bhojpuri aliases, 11 multi-stop trains, and Divyangjan concession fare math.
- `client/` — React + Vite + Tailwind PWA featuring the mock Android IRCTC app, bottom 40% high-contrast Saarthi Voice Overlay, Web Audio earcons, RMS noise monitor, Hinglish parser + Policy Guard, and Demo Lab.
- `server/` — Express server serving `client/dist` on port `3000` plus `/api/status`, `/api/stt-token`, and `/api/agent`.
