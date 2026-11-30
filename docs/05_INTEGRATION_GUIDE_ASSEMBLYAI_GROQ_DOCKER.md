# 05. Integration Guide: AssemblyAI v3, Groq Structured Outputs, Web Speech & Docker

## 1. Unified Express TypeScript Server (`server/index.ts`)
A single Node.js + Express server runs on `PORT` (default `3000`) inside Docker:
- Serves built frontend assets from `client/dist` with SPA fallback (`* -> index.html`).
- Never crashes when `.env` is absent. Reads `process.env.ASSEMBLYAI_API_KEY` and `process.env.GROQ_API_KEY` safely.
- Exposes 3 API endpoints:
  1. `GET /api/status`
  2. `GET /api/stt-token`
  3. `POST /api/agent`

### `GET /api/status`
Returns active capabilities so the frontend automatically chooses Local vs. Cloud modes without leaking any secrets:
```ts
const sttAvailable = Boolean(process.env.ASSEMBLYAI_API_KEY?.trim());
const agentAvailable = Boolean(process.env.GROQ_API_KEY?.trim());
res.json({
  sttAvailable,
  agentAvailable,
  defaultSttMode: sttAvailable ? "assemblyai" : "web-speech",
  defaultAgentMode: agentAvailable ? "groq" : "local",
  groqModel: process.env.GROQ_MODEL || "openai/gpt-oss-20b"
});
```

---

## 2. AssemblyAI v3 Streaming Integration (Optional Cloud STT)

### Why Push-to-Talk Token Lifecycle Matters
AssemblyAI v3 Streaming bills based on **how long the WebSocket stays open**, not just spoken audio. Never leave a WebSocket open while the user is idle.

### Step 1: Server-Side Temporary Token Minting (`server/routes/sttToken.ts`)
Never expose `ASSEMBLYAI_API_KEY` in frontend code. Mint a 60-second temporary token from Express:
```ts
router.get("/stt-token", async (_req, res) => {
  const apiKey = process.env.ASSEMBLYAI_API_KEY?.trim();
  if (!apiKey) {
    return res.status(400).json({ error: "ASSEMBLYAI_API_KEY not set" });
  }

  const response = await fetch(
    "https://streaming.assemblyai.com/v3/token?expires_in_seconds=60",
    {
      method: "GET",
      headers: { Authorization: apiKey } // No "Bearer " prefix
    }
  );

  if (!response.ok) {
    const text = await response.text();
    return res.status(502).json({ error: "Failed to mint AssemblyAI token", details: text });
  }

  const data = (await response.json()) as { token: string };
  return res.json({ token: data.token });
});
```

### Step 2: Browser PCM Streaming & Hold-to-Talk Lifecycle (`client/src/audio/assemblyStream.ts`)
1. **On Hold-to-Talk Press:**
   - Cancel `speechSynthesis` immediately.
   - Request a token from `/api/stt-token`.
   - Open WebSocket to:
     ```text
     wss://streaming.assemblyai.com/v3/ws?token=<TOKEN>&sample_rate=16000&speech_model=assemblyai-stt-3-7-realtime-agent&encoding=pcm_s16le
     ```
   - Capture microphone audio via `AudioContext({ sampleRate: 16000 })` and `client/public/pcm-processor.js` (`AudioWorkletNode`) that:
     - Converts Float32 mono frames to 16-bit signed little-endian PCM (`Int16Array`).
     - Streams binary PCM chunks over the WebSocket (`ws.send(pcmBuffer)`).
     - Computes frame RMS energy in parallel and posts it to the main thread for `noiseMonitor`.
2. **While Holding:**
   - Handle incoming JSON messages where `data.type === "Turn"`.
   - Render `data.transcript` in real time in Saarthi's 24px+ caption stage.
   - Track word confidence averages across `data.words`.
3. **On Release:**
   - Stop AudioWorklet capture.
   - Send `ws.send(JSON.stringify({ type: "Terminate" }))` to flush the final turn.
   - Wait up to 1.5s for the final `Turn` (`end_of_turn: true`) or `Termination` event, compute average word confidence, and close the WebSocket immediately.
   - Pass `{ transcript, confidence, ambientNoiseHigh }` into the Agent Orchestrator.
4. **Error Fallback:** If token minting or WebSocket connection fails, immediately notify the user subtly and switch that session to Browser Web Speech API so recording never breaks.

---

## 3. Groq Structured Outputs Integration (Optional Cloud Agent)

### Model Selection (`server/routes/agent.ts`)
- Default model: `openai/gpt-oss-20b` (supports Groq `strict: true` constrained decoding with lowest voice-turn latency).
- Optional larger model via env: `openai/gpt-oss-120b` (also supports `strict: true`).

### Strict JSON Schema Rules for Groq (`server/schema/actionPlanSchema.ts`)
Groq `strict: true` requires:
- Every object defines `additionalProperties: false`.
- Every property in `properties` is listed inside `required`.
- Optional/empty values use union types like `["string", "null"]`.

```ts
export const ACTION_PLAN_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: [
    "updatedSlots",
    "steps",
    "speakText",
    "needsConfirmation",
    "globalCommand"
  ],
  properties: {
    updatedSlots: {
      type: "object",
      additionalProperties: false,
      required: [
        "from", "to", "date", "trainNo", "trainName",
        "travelClass", "quota", "concessionActive", "companion"
      ],
      properties: {
        from: { type: ["string", "null"] },
        to: { type: ["string", "null"] },
        date: { type: ["string", "null"] },
        trainNo: { type: ["string", "null"] },
        trainName: { type: ["string", "null"] },
        travelClass: {
          type: ["string", "null"],
          enum: ["SL", "3E", "3A", "2A", "1A", "CC", "EC", "2S", null]
        },
        quota: { type: "string", enum: ["HP", "GN", "TQ"] },
        concessionActive: { type: "boolean" },
        companion: { type: ["string", "null"] }
      }
    },
    steps: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["action", "label", "field", "value"],
        properties: {
          action: {
            type: "string",
            enum: [
              "DISMISS_POPUP", "FILL_SEARCH", "SEARCH_TRAINS",
              "SELECT_TRAIN_CLASS", "ASK_CLARIFICATION",
              "REQUEST_QUOTA_FALLBACK", "APPLY_QUOTA_CHANGE",
              "ASK_CONFIRMATION", "OPEN_PASSENGER_SCREEN",
              "AUTOFILL_PASSENGER_VAULT", "GENERATE_CAPTCHA",
              "VERIFY_CAPTCHA", "HANDOFF_UPI_PAYMENT",
              "OPEN_TYPED_FALLBACK", "RESET_BOOKING", "GO_BACK", "SPEAK_ONLY"
            ]
          },
          label: { type: "string" },
          field: { type: ["string", "null"] },
          value: { type: ["string", "null"] }
        }
      }
    },
    speakText: { type: "string" },
    needsConfirmation: { type: "boolean" },
    globalCommand: {
      type: ["string", "null"],
      enum: ["REPEAT", "GO_BACK", "START_OVER", "CANCEL", "SLOWER", "HELP", null]
    }
  }
};
```

### Groq Request Pattern
- Endpoint: `POST https://api.groq.com/openai/v1/chat/completions`
- Pass compact catalog summary (valid station codes + 11 seeded trains) and the current `AgentTurnRequest` (containing `safeProfile` only, **never** full IDs).
- Instruct Groq:
  - Resolve Hinglish/Hindi numbers and mid-sentence self-corrections (`wait no`, `nahi`, `matlab`) so the latest value wins.
  - Never invent station codes or train numbers outside the seeded catalog.
  - Never emit `APPLY_QUOTA_CHANGE` unless `quotaChangeConfirmed` is true or the user explicitly agreed on `QUOTA_FALLBACK`.
  - Keep `speakText` warm, clear, natural Hinglish under 25 words.
- **Fallback Behavior:** If `GROQ_API_KEY` is missing, returns `429`/5xx, or times out (> 6s), return HTTP `503` with `{ fallbackToLocal: true }`, and the client seamlessly invokes `planLocalTurn()` for that turn.

---

## 4. Zero-Key Browser Web Speech API Fallback (`useVoice.ts`)
- Checks `window.SpeechRecognition || window.webkitSpeechRecognition`.
- Configures `interimResults = true`, `continuous = false`, `maxAlternatives = 3`, defaulting to `en-IN` with a quick `hi-IN` toggle in the overlay header.
- **Chrome Confidence Quirk:** On some Android/desktop Chrome versions, valid transcripts can occasionally return `confidence === 0`. Treat `confidence > 0 && confidence < 0.6` as low confidence, while treating empty/whitespace transcripts as failed recognition.
- **TTS (`speechSynthesis`):** Selects an `en-IN` or `hi-IN` voice if installed, falls back cleanly to default voice, applies `rate = 1.0` (or `0.78` when `"slower"` is active), and cancels immediately on hold-to-talk press.
- **Unsupported Browser / Denied Mic:** Displays a calm banner inside `SaarthiOverlay` and opens the built-in typed input bar automatically.

---

## 5. Docker & Environment Files

### `.env.example`
```env
PORT=3000

# Optional: Real-time Hinglish Speech-to-Text via AssemblyAI v3 Streaming
# Leave empty to run in 100% Zero-Key Mode using Browser Web Speech API
ASSEMBLYAI_API_KEY=

# Optional: Agentic Action Planner via Groq Structured Outputs
# Leave empty to run in 100% Zero-Key Mode using Built-in Local Hinglish Engine
GROQ_API_KEY=
GROQ_MODEL=openai/gpt-oss-20b
```

### `docker-compose.yml`
```yaml
services:
  saarthi:
    build: .
    ports:
      - "3000:3000"
    environment:
      - PORT=3000
      - ASSEMBLYAI_API_KEY=${ASSEMBLYAI_API_KEY:-}
      - GROQ_API_KEY=${GROQ_API_KEY:-}
      - GROQ_MODEL=${GROQ_MODEL:-openai/gpt-oss-20b}
    restart: unless-stopped
```

### `Dockerfile`
```dockerfile
FROM node:20-alpine AS builder
WORKDIR /app

COPY client/package*.json ./client/
COPY server/package*.json ./server/
RUN npm ci --prefix client && npm ci --prefix server

COPY shared ./shared
COPY client ./client
COPY server ./server

RUN npm run build --prefix client
RUN npm run build --prefix server

FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000

COPY server/package*.json ./server/
RUN npm ci --omit=dev --prefix server

COPY --from=builder /app/server/dist ./server/dist
COPY --from=builder /app/client/dist ./client/dist

EXPOSE 3000
CMD ["node", "server/dist/server/index.js"]
```
