import type { IncomingMessage, ServerResponse } from "http";
import { readJsonBody, sendJson } from "./_utils";

export default async function handler(
  req: IncomingMessage & { body?: unknown },
  res: ServerResponse
) {
  if (req.method !== "POST") {
    sendJson(res, 405, { error: "Method not allowed" });
    return;
  }

  const apiKey = process.env.ASSEMBLYAI_API_KEY?.trim();
  if (!apiKey) {
    sendJson(res, 503, {
      fallbackToBrowser: true,
      error: "ASSEMBLYAI_API_KEY not set in environment"
    });
    return;
  }

  const body = await readJsonBody<{ text?: string; voiceId?: string }>(req);
  const text = body?.text?.trim();
  if (!text) {
    sendJson(res, 400, { error: "Missing text for TTS" });
    return;
  }

  const voiceId =
    body?.voiceId?.trim() || process.env.ASSEMBLYAI_TTS_VOICE?.trim() || "aai-kyla";
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);

  try {
    const response = await fetch("https://tts.us.assemblyai.com/v1/speech", {
      method: "POST",
      headers: {
        Authorization: apiKey,
        "Content-Type": "application/json"
      },
      signal: controller.signal,
      body: JSON.stringify({
        text: text.slice(0, 600),
        voice_id: voiceId,
        container: "wav",
        stream: false
      })
    });

    clearTimeout(timeout);

    if (!response.ok) {
      const details = await response.text();
      sendJson(res, 503, {
        fallbackToBrowser: true,
        error: `AssemblyAI TTS returned ${response.status}`,
        details
      });
      return;
    }

    const audioBuffer = Buffer.from(await response.arrayBuffer());
    res.statusCode = 200;
    res.setHeader("Content-Type", "audio/wav");
    res.setHeader("Cache-Control", "no-store");
    res.end(audioBuffer);
  } catch (err) {
    clearTimeout(timeout);
    const message = err instanceof Error ? err.message : "AssemblyAI TTS error";
    sendJson(res, 503, { fallbackToBrowser: true, error: message });
  }
}
