import type { IncomingMessage, ServerResponse } from "http";
import { SEEDED_STATIONS, SEEDED_TRAINS } from "../shared/railwayData";
import type { AgentActionPlan, AgentTurnRequest } from "../shared/types";
import { ACTION_PLAN_JSON_SCHEMA } from "../server/schema/actionPlanSchema";
import { readJsonBody, sendJson } from "./_utils";

const COMPACT_STATIONS = SEEDED_STATIONS.map(
  (s) => `${s.code}:${s.officialName}(${s.cityGroup})`
).join(", ");
const COMPACT_TRAINS = SEEDED_TRAINS.map(
  (t) =>
    `${t.trainNo} ${t.trainName} [${t.stops.map((s) => s.stationCode).join("->")}] classes:${t.classes.join("/")} divyangEligible:${t.divyangjanEligible}`
).join("\n");

const SYSTEM_PROMPT = `You are Saarthi, a warm, respectful English voice assistant helping blind and low-vision Indian rail passengers book Divyangjan concession train tickets on IRCTC.

CATALOG STATIONS:
${COMPACT_STATIONS}

CATALOG TRAINS:
${COMPACT_TRAINS}

STRICT RULES:
1. Never invent station codes or train numbers outside the catalog above.
2. Map all spoken travel class phrases accurately to canonical IRCTC codes:
   - "third AC", "3rd AC", "three AC", "3 tier AC", "3 tier", "teen AC", "3A" -> "3A"
   - "third AC economy", "3rd AC economy", "3E" -> "3E"
   - "second AC", "2nd AC", "two AC", "2 tier AC", "do AC", "2A" -> "2A"
   - "first AC", "1st AC", "first class AC", "1 tier AC", "1A" -> "1A"
   - "sleeper", "sleeper class", "SL" -> "SL"
   - "chair car", "AC chair car", "CC" -> "CC"
   - "executive", "executive chair car", "EC" -> "EC"
   - "second sitting", "2nd sitting", "2S" -> "2S"
3. Map quota phrases accurately: "disability", "divyang", "divyangjan", "handicap", "handicapped", "differently abled", "concession" -> "HP" (concessionActive=true); "tatkal" -> "TQ"; "general" -> "GN".
4. Understand English, Hindi, and Hinglish inputs (teen=3, pachees=25, chaubees=24) and mid-sentence self-corrections (wait no, nahi, matlab, I mean) so the LATEST spoken value wins without losing other slots.
5. Preserve existing slots unless overwritten or reset.
6. If hpSeatsAvailable == 0 and quota is HP, emit REQUEST_QUOTA_FALLBACK and ask explicitly before switching to GN. Never emit APPLY_QUOTA_CHANGE unless currentScreen == "QUOTA_FALLBACK" and the user explicitly said yes/haan.
7. Divyangjan concession is NOT allowed on Tatkal (TQ) or Vande Bharat (22549). If requested with concessionActive=true, emit ASK_CLARIFICATION and explain politely.
8. On CONFIRM_TRIP, if user agrees (yes/haan), emit OPEN_PASSENGER_SCREEN, AUTOFILL_PASSENGER_VAULT, GENERATE_CAPTCHA. Speak only last 4 digits from safeProfile.maskedDisabilityLast4.
9. On CAPTCHA, if spoken characters/phonetic words match activeCaptcha, emit VERIFY_CAPTCHA and HANDOFF_UPI_PAYMENT.
10. Always respond in clear, warm, natural English in speakText, under 25 words, with zero em dashes.`;

export default async function handler(
  req: IncomingMessage & { body?: unknown },
  res: ServerResponse
) {
  if (req.method !== "POST") {
    sendJson(res, 405, { error: "Method not allowed" });
    return;
  }

  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) {
    sendJson(res, 503, {
      fallbackToLocal: true,
      error: "GROQ_API_KEY not set in environment - using Local Mode"
    });
    return;
  }

  const body = await readJsonBody<AgentTurnRequest>(req);
  if (!body || typeof body.transcript !== "string") {
    sendJson(res, 400, { error: "Invalid AgentTurnRequest payload" });
    return;
  }

  const model = process.env.GROQ_MODEL?.trim() || "openai/gpt-oss-20b";
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);

  try {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`
      },
      signal: controller.signal,
      body: JSON.stringify({
        model,
        temperature: 0.1,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          {
            role: "user",
            content: JSON.stringify({
              today: new Date().toISOString().slice(0, 10),
              turn: body
            })
          }
        ],
        response_format: {
          type: "json_schema",
          json_schema: {
            name: "saarthi_action_plan",
            strict: true,
            schema: ACTION_PLAN_JSON_SCHEMA
          }
        }
      })
    });

    clearTimeout(timeout);

    if (!response.ok) {
      const details = await response.text();
      sendJson(res, 503, {
        fallbackToLocal: true,
        error: `Groq returned ${response.status}`,
        details
      });
      return;
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const rawContent = data.choices?.[0]?.message?.content;
    if (!rawContent) {
      sendJson(res, 503, {
        fallbackToLocal: true,
        error: "Empty Groq structured output"
      });
      return;
    }

    const parsed = JSON.parse(rawContent) as Omit<
      AgentActionPlan,
      "engine" | "transcript" | "confidence"
    >;

    const plan: AgentActionPlan = {
      engine: "groq",
      transcript: body.transcript,
      confidence: body.confidence,
      ...parsed
    };

    sendJson(res, 200, plan);
  } catch (err) {
    clearTimeout(timeout);
    const message = err instanceof Error ? err.message : "Groq request failed";
    sendJson(res, 503, { fallbackToLocal: true, error: message });
  }
}
