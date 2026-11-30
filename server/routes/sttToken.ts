import { Router } from "express";

const router = Router();

router.get("/stt-token", async (_req, res) => {
  const apiKey = process.env.ASSEMBLYAI_API_KEY?.trim();
  if (!apiKey) {
    return res.status(400).json({ error: "ASSEMBLYAI_API_KEY not set in .env" });
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);

    const response = await fetch(
      "https://streaming.assemblyai.com/v3/token?expires_in_seconds=60",
      {
        method: "GET",
        headers: {
          Authorization: apiKey
        },
        signal: controller.signal
      }
    );

    clearTimeout(timer);

    if (!response.ok) {
      const details = await response.text();
      return res.status(502).json({
        error: "Failed to mint AssemblyAI temporary token",
        details
      });
    }

    const data = (await response.json()) as { token?: string };
    if (!data.token) {
      return res.status(502).json({ error: "AssemblyAI token missing in response" });
    }

    return res.json({ token: data.token });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown token error";
    return res.status(502).json({ error: "AssemblyAI request failed", details: message });
  }
});

export default router;
