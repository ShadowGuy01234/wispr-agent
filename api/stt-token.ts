import type { IncomingMessage, ServerResponse } from "http";
import { sendJson } from "./_utils";

export default async function handler(_req: IncomingMessage, res: ServerResponse) {
  const apiKey = process.env.ASSEMBLYAI_API_KEY?.trim();
  if (!apiKey) {
    sendJson(res, 400, { error: "ASSEMBLYAI_API_KEY not set in environment" });
    return;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);

    const response = await fetch(
      "https://streaming.assemblyai.com/v3/token?expires_in_seconds=60",
      {
        method: "GET",
        headers: { Authorization: apiKey },
        signal: controller.signal
      }
    );

    clearTimeout(timer);

    if (!response.ok) {
      const details = await response.text();
      sendJson(res, 502, { error: "Failed to mint AssemblyAI token", details });
      return;
    }

    const data = (await response.json()) as { token?: string };
    if (!data.token) {
      sendJson(res, 502, { error: "AssemblyAI token missing in response" });
      return;
    }

    sendJson(res, 200, { token: data.token });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown token error";
    sendJson(res, 502, { error: "AssemblyAI request failed", details: message });
  }
}
