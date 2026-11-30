import type { IncomingMessage, ServerResponse } from "http";
import type { EngineStatusResponse } from "../shared/types";
import { sendJson } from "./_utils";

export default function handler(_req: IncomingMessage, res: ServerResponse) {
  const sttAvailable = Boolean(process.env.ASSEMBLYAI_API_KEY?.trim());
  const agentAvailable = Boolean(process.env.GROQ_API_KEY?.trim());

  const payload: EngineStatusResponse = {
    sttAvailable,
    ttsAvailable: sttAvailable,
    agentAvailable,
    defaultSttMode: sttAvailable ? "assemblyai" : "web-speech",
    defaultTtsMode: sttAvailable ? "assemblyai" : "browser",
    defaultAgentMode: agentAvailable ? "groq" : "local",
    groqModel: process.env.GROQ_MODEL?.trim() || "openai/gpt-oss-20b"
  };

  sendJson(res, 200, payload);
}
