import { Router } from "express";

const router = Router();

router.post("/tts", async (req, res) => {
  const apiKey = process.env.ASSEMBLYAI_API_KEY?.trim();
  if (!apiKey) {
    return res.status(503).json({
      fallbackToBrowser: true,
      error: "ASSEMBLYAI_API_KEY not set in .env"
    });
  }

  const body = req.body as { text?: string; voiceId?: string };
  const text = body?.text?.trim();
  if (!text) {
    return res.status(400).json({ error: "Missing text for TTS" });
  }

  const voiceId = body.voiceId?.trim() || process.env.ASSEMBLYAI_TTS_VOICE?.trim() || "aai-kyla";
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
      return res.status(503).json({
        fallbackToBrowser: true,
        error: `AssemblyAI TTS returned ${response.status}`,
        details
      });
    }

    const audioBuffer = Buffer.from(await response.arrayBuffer());
    res.setHeader("Content-Type", "audio/wav");
    res.setHeader("Cache-Control", "no-store");
    return res.send(audioBuffer);
  } catch (err) {
    clearTimeout(timeout);
    const message = err instanceof Error ? err.message : "AssemblyAI TTS error";
    return res.status(503).json({
      fallbackToBrowser: true,
      error: message
    });
  }
});

export default router;
