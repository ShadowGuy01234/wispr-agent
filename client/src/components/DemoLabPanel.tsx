import React, { useState } from "react";
import type { BookingSlots, EngineStatusResponse, IrctcScreen } from "@shared/types";
import {
  Activity,
  Cpu,
  EyeOff,
  MicOff,
  RotateCcw,
  Send,
  Terminal,
  VolumeX
} from "lucide-react";
import type { TraceLogEntry } from "../hooks/useActionRunner";
import type { SttEngineMode, TtsEngineMode } from "../hooks/useVoice";

export type AgentEngineMode = "groq" | "local";

interface DemoLabPanelProps {
  engineStatus: EngineStatusResponse;
  sttMode: SttEngineMode;
  ttsMode: TtsEngineMode;
  agentMode: AgentEngineMode;
  cloudNotice: string | null;
  currentScreen: IrctcScreen;
  slots: BookingSlots;
  hpSeatsAvailable: number;
  simulateHighNoise: boolean;
  simulateLowConfidence: boolean;
  mockTalkBack: boolean;
  blindfoldMode: boolean;
  traceLogs: TraceLogEntry[];
  onSwitchSttMode: (mode: SttEngineMode) => void;
  onSwitchTtsMode: (mode: TtsEngineMode) => void;
  onSwitchAgentMode: (mode: AgentEngineMode) => void;
  onSubmitDemoUtterance: (text: string) => void;
  onToggleHpSeats: () => void;
  onToggleSimulateNoise: () => void;
  onToggleSimulateLowConf: () => void;
  onToggleMockTalkBack: () => void;
  onToggleBlindfold: () => void;
  onResetAll: () => void;
}

const PRESET_PROMPTS = [
  {
    label: "Golden Flow (Self-Correction)",
    text: "Book a 3rd AC disability ticket on the Chauri Chaura Express from Gorakhpur to Kanpur for November 24th, wait no, make it November 25th, and add Saksham as my companion."
  },
  {
    label: "Hinglish: teen AC, pachees Nov",
    text: "Lucknow se Mumbai teen AC pachees November"
  },
  {
    label: "Confirm: Haan",
    text: "Haan"
  },
  {
    label: "Mid-flow edit: Sleeper kar do",
    text: "nahi, sleeper kar do"
  },
  {
    label: "Guardrail: Vande Bharat",
    text: "Vande Bharat disability ticket Gorakhpur se Lucknow 25 November CC"
  },
  {
    label: "Start over",
    text: "Start over"
  }
];

export const DemoLabPanel: React.FC<DemoLabPanelProps> = ({
  engineStatus,
  sttMode,
  ttsMode,
  agentMode,
  cloudNotice,
  currentScreen,
  slots,
  hpSeatsAvailable,
  simulateHighNoise,
  simulateLowConfidence,
  mockTalkBack,
  blindfoldMode,
  traceLogs,
  onSwitchSttMode,
  onSwitchTtsMode,
  onSwitchAgentMode,
  onSubmitDemoUtterance,
  onToggleHpSeats,
  onToggleSimulateNoise,
  onToggleSimulateLowConf,
  onToggleMockTalkBack,
  onToggleBlindfold,
  onResetAll
}) => {
  const [demoInput, setDemoInput] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = demoInput.trim();
    if (!cleaned) return;
    setDemoInput("");
    onSubmitDemoUtterance(cleaned);
  };

  return (
    <aside
      aria-label="Saarthi Inspector and Demo Lab"
      className="flex h-full flex-col gap-3 overflow-y-auto rounded-2xl border border-studio-border bg-studio-panel p-4 text-slate-100 shadow-2xl"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-studio-border pb-3">
        <div>
          <h2 className="text-base font-extrabold tracking-tight text-white">
            Inspector &amp; Demo Lab
          </h2>
          <p className="text-xs text-slate-400">
            Test Hinglish self-corrections, guardrails &amp; live IRCTC automation
          </p>
        </div>
        <span
          className={`rounded-md border px-2.5 py-1 font-mono text-[11px] font-bold ${
            agentMode === "groq"
              ? "border-violet-500/40 bg-violet-500/15 text-violet-300"
              : "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
          }`}
        >
          {agentMode === "groq" ? `GROQ:${engineStatus.groqModel}` : "LOCAL ZERO-KEY"}
        </span>
      </div>

      {/* Engine Toggles */}
      <div className="grid grid-cols-3 gap-2 text-xs">
        <div className="rounded-xl border border-studio-border bg-studio-inset p-2">
          <p className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-slate-400">
            STT (Mic)
          </p>
          <div className="mt-1.5 flex flex-col gap-1">
            <button
              type="button"
              onClick={() => onSwitchSttMode("web-speech")}
              className={`rounded-md px-2 py-1 text-[10.5px] font-bold transition ${
                sttMode === "web-speech"
                  ? "bg-saarthi-amber text-slate-950"
                  : "bg-studio-panel text-slate-300 hover:text-white"
              }`}
            >
              Web Speech
            </button>
            <button
              type="button"
              onClick={() => onSwitchSttMode("assemblyai")}
              className={`rounded-md px-2 py-1 text-[10.5px] font-bold transition ${
                sttMode === "assemblyai"
                  ? "bg-saarthi-amber text-slate-950"
                  : "bg-studio-panel text-slate-300 hover:text-white"
              }`}
            >
              AssemblyAI
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-studio-border bg-studio-inset p-2">
          <p className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-slate-400">
            TTS (Voice)
          </p>
          <div className="mt-1.5 flex flex-col gap-1">
            <button
              type="button"
              onClick={() => onSwitchTtsMode("browser")}
              className={`rounded-md px-2 py-1 text-[10.5px] font-bold transition ${
                ttsMode === "browser"
                  ? "bg-saarthi-amber text-slate-950"
                  : "bg-studio-panel text-slate-300 hover:text-white"
              }`}
            >
              Browser TTS
            </button>
            <button
              type="button"
              onClick={() => onSwitchTtsMode("assemblyai")}
              className={`rounded-md px-2 py-1 text-[10.5px] font-bold transition ${
                ttsMode === "assemblyai"
                  ? "bg-saarthi-amber text-slate-950"
                  : "bg-studio-panel text-slate-300 hover:text-white"
              }`}
            >
              AssemblyAI TTS
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-studio-border bg-studio-inset p-2">
          <p className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-slate-400">
            Agent Brain
          </p>
          <div className="mt-1.5 flex flex-col gap-1">
            <button
              type="button"
              onClick={() => onSwitchAgentMode("local")}
              className={`rounded-md px-2 py-1 text-[10.5px] font-bold transition ${
                agentMode === "local"
                  ? "bg-emerald-400 text-slate-950"
                  : "bg-studio-panel text-slate-300 hover:text-white"
              }`}
            >
              Local TS
            </button>
            <button
              type="button"
              onClick={() => onSwitchAgentMode("groq")}
              className={`rounded-md px-2 py-1 text-[10.5px] font-bold transition ${
                agentMode === "groq"
                  ? "bg-violet-400 text-slate-950"
                  : "bg-studio-panel text-slate-300 hover:text-white"
              }`}
            >
              Groq AI
            </button>
          </div>
        </div>
      </div>

      {cloudNotice && (
        <div
          role="status"
          className="rounded-xl border border-saarthi-amber/50 bg-saarthi-amber/10 px-3 py-2 text-xs font-semibold text-amber-200"
        >
          {cloudNotice}
        </div>
      )}

      {/* Demo Mode Typed Input */}
      <div className="rounded-xl border border-studio-border bg-studio-inset p-3">
        <label
          htmlFor="demo-mode-input"
          className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-saarthi-amber"
        >
          <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
          Demo Mode Utterance
        </label>
        <form onSubmit={handleSubmit} className="mt-2 flex gap-2">
          <input
            id="demo-mode-input"
            type="text"
            value={demoInput}
            onChange={(e) => setDemoInput(e.target.value)}
            placeholder='e.g. "teen AC, pachees November, Gorakhpur se Kanpur"'
            className="flex-1 rounded-lg border border-studio-border bg-studio-panel px-3 py-2 text-sm text-white placeholder-slate-500"
          />
          <button
            type="submit"
            aria-label="Run Demo Mode command"
            className="inline-flex items-center gap-1.5 rounded-lg bg-saarthi-amber px-3.5 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-300"
          >
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
            Run
          </button>
        </form>

        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {PRESET_PROMPTS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => onSubmitDemoUtterance(p.text)}
              className="rounded-md border border-studio-border bg-studio-panel px-2.5 py-1 text-[11px] font-semibold text-slate-200 transition hover:border-saarthi-amber hover:text-saarthi-amber"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Judge Scenario Switches */}
      <div className="rounded-xl border border-studio-border bg-studio-inset p-3">
        <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
          Judge Scenario Switches
        </p>
        <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
          <button
            type="button"
            onClick={onToggleHpSeats}
            className={`flex items-center justify-between rounded-lg border px-2.5 py-2 font-semibold transition ${
              hpSeatsAvailable === 0
                ? "border-saarthi-amber bg-saarthi-amber/15 text-amber-200"
                : "border-studio-border bg-studio-panel text-slate-200 hover:border-slate-500"
            }`}
          >
            <span>HP Quota Seats</span>
            <span className="font-mono text-[11px] font-bold">
              {hpSeatsAvailable === 0 ? "0 (FALLBACK)" : "4 AVAIL"}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleSimulateNoise}
            className={`flex items-center justify-between rounded-lg border px-2.5 py-2 font-semibold transition ${
              simulateHighNoise
                ? "border-rose-500 bg-rose-500/15 text-rose-200"
                : "border-studio-border bg-studio-panel text-slate-200 hover:border-slate-500"
            }`}
          >
            <span className="flex items-center gap-1">
              <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
              Station Noise
            </span>
            <span className="font-mono text-[11px]">{simulateHighNoise ? "ON" : "OFF"}</span>
          </button>

          <button
            type="button"
            onClick={onToggleSimulateLowConf}
            className={`flex items-center justify-between rounded-lg border px-2.5 py-2 font-semibold transition ${
              simulateLowConfidence
                ? "border-rose-500 bg-rose-500/15 text-rose-200"
                : "border-studio-border bg-studio-panel text-slate-200 hover:border-slate-500"
            }`}
          >
            <span className="flex items-center gap-1">
              <MicOff className="h-3.5 w-3.5" aria-hidden="true" />
              Low Conf (0.42)
            </span>
            <span className="font-mono text-[11px]">
              {simulateLowConfidence ? "ARMED" : "OFF"}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleMockTalkBack}
            className={`flex items-center justify-between rounded-lg border px-2.5 py-2 font-semibold transition ${
              mockTalkBack
                ? "border-saarthi-amber bg-saarthi-amber/15 text-amber-200"
                : "border-studio-border bg-studio-panel text-slate-200 hover:border-slate-500"
            }`}
          >
            <span>Before Saarthi (TB)</span>
            <span className="font-mono text-[11px]">{mockTalkBack ? "ON" : "OFF"}</span>
          </button>

          <button
            type="button"
            onClick={onToggleBlindfold}
            className={`flex items-center justify-between rounded-lg border px-2.5 py-2 font-semibold transition ${
              blindfoldMode
                ? "border-saarthi-amber bg-saarthi-amber/15 text-amber-200"
                : "border-studio-border bg-studio-panel text-slate-200 hover:border-slate-500"
            }`}
          >
            <span className="flex items-center gap-1">
              <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
              Blindfold Mode
            </span>
            <span className="font-mono text-[11px]">{blindfoldMode ? "ON" : "OFF"}</span>
          </button>

          <button
            type="button"
            onClick={onResetAll}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-studio-border bg-studio-panel px-2.5 py-2 font-bold text-white transition hover:border-irctc-coral hover:text-irctc-coral"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset Booking
          </button>
        </div>
      </div>

      {/* Extracted Slots Telemetry */}
      <div className="rounded-xl border border-studio-border bg-studio-inset p-3">
        <div className="flex items-center justify-between text-xs">
          <span className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-slate-300">
            <Cpu className="h-3.5 w-3.5 text-saarthi-amber" aria-hidden="true" />
            Slot State ({currentScreen})
          </span>
          <span className="font-mono text-[10px] text-emerald-400">VAULT MASKED</span>
        </div>
        <pre className="mt-1.5 overflow-x-auto rounded-lg bg-[#080B10] p-2 font-mono text-[11px] text-emerald-300">
          {JSON.stringify(slots, null, 2)}
        </pre>
      </div>

      {/* Live Execution Trace */}
      <div className="flex min-h-[150px] flex-1 flex-col rounded-xl border border-studio-border bg-studio-inset p-3">
        <p className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
          <Activity className="h-3.5 w-3.5 text-saarthi-amber" aria-hidden="true" />
          Live Agent Execution Trace
        </p>
        <div className="mt-2 flex-1 space-y-1.5 overflow-y-auto pr-1 text-xs">
          {traceLogs.length === 0 ? (
            <p className="text-slate-500">
              Hold Spacebar or pick a Demo Mode preset to watch step-by-step IRCTC automation.
            </p>
          ) : (
            traceLogs.map((entry) => (
              <div
                key={entry.id}
                className="rounded-lg border border-studio-border bg-studio-panel px-2.5 py-1.5"
              >
                <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                  <span
                    className={`font-bold uppercase ${
                      entry.engine === "policy"
                        ? "text-rose-400"
                        : entry.engine === "groq"
                        ? "text-violet-300"
                        : "text-emerald-300"
                    }`}
                  >
                    {entry.engine}
                  </span>
                  <span className="text-slate-500">{entry.time}</span>
                </div>
                <p className="mt-0.5 font-medium text-slate-100">{entry.summary}</p>
                {entry.detail && (
                  <p className="mt-0.5 truncate font-mono text-[10px] text-saarthi-amber">
                    {entry.detail}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </aside>
  );
};
