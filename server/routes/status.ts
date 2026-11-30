import { Router } from "express";
import type { EngineStatusResponse } from "../../shared/types";

const router = Router();

router.get("/status", (_req, res) => {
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

  return res.json(payload);
});

export default router;
