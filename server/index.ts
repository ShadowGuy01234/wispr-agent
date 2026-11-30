import fs from "fs";
import path from "path";
import dotenv from "dotenv";
import express from "express";
import agentRouter from "./routes/agent";
import statusRouter from "./routes/status";
import sttTokenRouter from "./routes/sttToken";
import ttsRouter from "./routes/tts";

const candidateEnvPaths = [
  path.resolve(process.cwd(), ".env"),
  path.resolve(__dirname, "../.env"),
  path.resolve(__dirname, "../../../.env")
];
const envPath = candidateEnvPaths.find((p) => fs.existsSync(p));
if (envPath) {
  dotenv.config({ path: envPath });
}

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.use(express.json({ limit: "256kb" }));

app.use("/api", statusRouter);
app.use("/api", sttTokenRouter);
app.use("/api", ttsRouter);
app.use("/api", agentRouter);

// Locate built Vite client assets in both dev (tsx) and prod (server/dist/server/index.js)
const candidateDistPaths = [
  path.resolve(__dirname, "../../../client/dist"),
  path.resolve(__dirname, "../client/dist"),
  path.resolve(process.cwd(), "client/dist")
];

const clientDistDir = candidateDistPaths.find((p) => fs.existsSync(path.join(p, "index.html")));

if (clientDistDir) {
  app.use(express.static(clientDistDir));
  app.get("*", (_req, res) => {
    res.sendFile(path.join(clientDistDir, "index.html"));
  });
} else {
  app.get("/", (_req, res) => {
    res.status(200).send(
      "Saarthi API server running. Run `npm run build --prefix client` or open the Vite dev server on :5173."
    );
  });
}

app.listen(PORT, () => {
  const sttMode = process.env.ASSEMBLYAI_API_KEY?.trim() ? "AssemblyAI v3" : "Browser Web Speech";
  const agentMode = process.env.GROQ_API_KEY?.trim() ? "Groq AI" : "Local Zero-Key Engine";
  console.log(`Saarthi server listening on http://localhost:${PORT} [STT: ${sttMode} | Agent: ${agentMode}]`);
});
