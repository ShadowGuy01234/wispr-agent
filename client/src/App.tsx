import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { allocateDivyangjanBerths, calculateDivyangjanFare } from "@shared/fareRules";
import { STATION_BY_CODE, findMatchingTrainSegments } from "@shared/railwayData";
import type {
  AgentActionPlan,
  AgentTurnRequest,
  BookingSlots,
  ConfirmedTicket,
  EngineStatusResponse,
  IrctcScreen,
  TravelClass
} from "@shared/types";
import { SlidersHorizontal, TrainFront, X } from "lucide-react";
import { playEarcon } from "./audio/earcons";
import { DemoLabPanel, type AgentEngineMode } from "./components/DemoLabPanel";
import { PhoneFrame } from "./components/PhoneFrame";
import { SaarthiOverlay } from "./components/SaarthiOverlay";
import { IrctcCaptchaScreen } from "./components/irctc/IrctcCaptchaScreen";
import { IrctcHeader } from "./components/irctc/IrctcHeader";
import { IrctcHomeScreen } from "./components/irctc/IrctcHomeScreen";
import { IrctcPassengerScreen } from "./components/irctc/IrctcPassengerScreen";
import { IrctcPopupModal } from "./components/irctc/IrctcPopupModal";
import { IrctcSearchScreen } from "./components/irctc/IrctcSearchScreen";
import { IrctcTicketScreen } from "./components/irctc/IrctcTicketScreen";
import { IrctcTrainListScreen } from "./components/irctc/IrctcTrainListScreen";
import { IrctcUpiPaymentScreen } from "./components/irctc/IrctcUpiPaymentScreen";
import { generateCaptchaCode } from "./engine/captcha";
import { planLocalTurn } from "./engine/localPlanner";
import { applyPolicyGuard } from "./engine/policyGuard";
import { useActionRunner, type TraceLogEntry } from "./hooks/useActionRunner";
import { useInactivity } from "./hooks/useInactivity";
import { useVault } from "./hooks/useVault";
import { useVoice, type SttEngineMode, type TtsEngineMode } from "./hooks/useVoice";

const INITIAL_SLOTS: BookingSlots = {
  from: null,
  to: null,
  date: null,
  trainNo: null,
  trainName: null,
  travelClass: null,
  quota: "HP",
  concessionActive: true,
  companion: null
};

const DEFAULT_CAPTION =
  "Hello! Hold Spacebar or press the Talk button below to tell me your train journey.";

const SCREEN_BACK_MAP: Record<IrctcScreen, IrctcScreen> = {
  HOME: "HOME",
  SEARCH: "HOME",
  TRAIN_LIST: "SEARCH",
  QUOTA_FALLBACK: "TRAIN_LIST",
  CONFIRM_TRIP: "TRAIN_LIST",
  PASSENGER: "CONFIRM_TRIP",
  CAPTCHA: "PASSENGER",
  PAYMENT: "CAPTCHA",
  TICKET: "HOME"
};

export function App() {
  const { vault, safeProfile, savedDraft, saveDraft, clearDraft } = useVault();

  const [engineStatus, setEngineStatus] = useState<EngineStatusResponse>({
    sttAvailable: false,
    ttsAvailable: false,
    agentAvailable: false,
    defaultSttMode: "web-speech",
    defaultTtsMode: "browser",
    defaultAgentMode: "local",
    groqModel: "openai/gpt-oss-20b"
  });
  const [sttMode, setSttMode] = useState<SttEngineMode>("web-speech");
  const [ttsMode, setTtsMode] = useState<TtsEngineMode>("browser");
  const [agentMode, setAgentMode] = useState<AgentEngineMode>("local");
  const [cloudNotice, setCloudNotice] = useState<string | null>(null);

  const [currentScreen, setCurrentScreen] = useState<IrctcScreen>("HOME");
  const [popupOpen, setPopupOpen] = useState(true);
  const [slots, setSlots] = useState<BookingSlots>(() =>
    savedDraft ? savedDraft.slots : { ...INITIAL_SLOTS }
  );
  const [activeCaptcha, setActiveCaptcha] = useState<string | null>(null);
  const [confirmedTicket, setConfirmedTicket] = useState<ConfirmedTicket | null>(null);

  const [hpSeatsAvailable, setHpSeatsAvailable] = useState<number>(4);
  const [simulateHighNoise, setSimulateHighNoise] = useState(false);
  const [simulateLowConfidence, setSimulateLowConfidence] = useState(false);
  const [mockTalkBack, setMockTalkBack] = useState(false);
  const [blindfoldMode, setBlindfoldMode] = useState(false);
  const [mobileLabOpen, setMobileLabOpen] = useState(false);

  const [failureCount, setFailureCount] = useState(0);
  const [showTypedFallback, setShowTypedFallback] = useState(false);
  const [captionText, setCaptionText] = useState<string>(() =>
    savedDraft
      ? "Your previous booking draft is saved. Speak to continue, or say start over."
      : DEFAULT_CAPTION
  );
  const [disambiguationOptions, setDisambiguationOptions] = useState<string[] | undefined>(
    undefined
  );
  const [traceLogs, setTraceLogs] = useState<TraceLogEntry[]>([]);
  const [lastActivityAt, setLastActivityAt] = useState<number>(() => Date.now());

  const lastSpokenRef = useRef<string>(DEFAULT_CAPTION);
  const processTurnRef = useRef<
    (input: { transcript: string; confidence: number; ambientNoiseHigh: boolean }) => Promise<void>
  >(async () => undefined);

  const addTrace = useCallback((entry: Omit<TraceLogEntry, "id" | "time">) => {
    const time = new Date().toLocaleTimeString("en-IN", { hour12: false });
    setTraceLogs((prev) => [
      {
        ...entry,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        time
      },
      ...prev.slice(0, 60)
    ]);
  }, []);

  useEffect(() => {
    fetch("/api/status")
      .then((r) => (r.ok ? r.json() : null))
      .then((data: EngineStatusResponse | null) => {
        if (!data) return;
        setEngineStatus(data);
        setSttMode(data.defaultSttMode);
        setTtsMode(data.defaultTtsMode);
        setAgentMode(data.defaultAgentMode);
      })
      .catch(() => undefined);
  }, []);

  const isPaymentScreen = currentScreen === "PAYMENT";

  const voice = useVoice({
    sttMode,
    ttsMode,
    disabled: isPaymentScreen,
    onUtteranceComplete: (res) => {
      void processTurnRef.current({
        transcript: res.transcript,
        confidence: simulateLowConfidence ? 0.42 : res.confidence,
        ambientNoiseHigh: simulateHighNoise || res.ambientNoiseHigh
      });
    },
    onFallbackNotice: (notice) => {
      setCloudNotice(notice);
    }
  });

  const speakAndCaption = useCallback(
    (text: string) => {
      if (!text) return;
      lastSpokenRef.current = text;
      setCaptionText(text);
      voice.speak(text);
    },
    [voice]
  );

  const handleResetAll = useCallback(() => {
    voice.cancelSpeech();
    clearDraft();
    setSlots({ ...INITIAL_SLOTS });
    setCurrentScreen("HOME");
    setPopupOpen(true);
    setActiveCaptcha(null);
    setConfirmedTicket(null);
    setFailureCount(0);
    setShowTypedFallback(false);
    setDisambiguationOptions(undefined);
    setSimulateLowConfidence(false);
    setCaptionText(DEFAULT_CAPTION);
    lastSpokenRef.current = DEFAULT_CAPTION;
    setLastActivityAt(Date.now());
  }, [clearDraft, voice]);

  const runnerCallbacks = useMemo(
    () => ({
      onSetScreen: (scr: IrctcScreen) => setCurrentScreen(scr),
      onSetPopupOpen: (open: boolean) => setPopupOpen(open),
      onSetActiveCaptcha: (code: string | null) => setActiveCaptcha(code),
      onResetBooking: handleResetAll,
      onGoBack: () => {
        setCurrentScreen((prev) => SCREEN_BACK_MAP[prev] ?? "HOME");
      },
      onOpenTypedFallback: () => setShowTypedFallback(true),
      onSpeak: (text: string) => speakAndCaption(text),
      onAddTrace: addTrace
    }),
    [addTrace, handleResetAll, speakAndCaption]
  );

  const runner = useActionRunner(runnerCallbacks);

  const processTurn = useCallback(
    async (input: {
      transcript: string;
      confidence: number;
      ambientNoiseHigh: boolean;
    }) => {
      setLastActivityAt(Date.now());
      if (simulateLowConfidence) {
        setSimulateLowConfidence(false);
      }

      const req: AgentTurnRequest = {
        transcript: input.transcript,
        confidence: input.confidence,
        ambientNoiseHigh: input.ambientNoiseHigh,
        currentScreen,
        popupOpen,
        slots,
        hpSeatsAvailable,
        quotaChangeConfirmed: false,
        activeCaptcha,
        failureCount,
        safeProfile
      };

      addTrace({
        engine: agentMode,
        summary: `Input: "${input.transcript || "<empty>"}"`,
        detail: `conf=${input.confidence.toFixed(2)} | noiseHigh=${input.ambientNoiseHigh}`
      });

      let rawPlan: AgentActionPlan;
      const localBaseline = planLocalTurn(req);
      if (agentMode === "groq" && engineStatus.agentAvailable) {
        try {
          const resp = await fetch("/api/agent", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(req)
          });
          if (!resp.ok) {
            throw new Error(`HTTP ${resp.status}`);
          }
          rawPlan = (await resp.json()) as AgentActionPlan;
          // Backfill any canonical slot that Groq missed if deterministic parser extracted it cleanly
          rawPlan.updatedSlots = {
            ...rawPlan.updatedSlots,
            from: rawPlan.updatedSlots.from ?? localBaseline.updatedSlots.from,
            to: rawPlan.updatedSlots.to ?? localBaseline.updatedSlots.to,
            date: rawPlan.updatedSlots.date ?? localBaseline.updatedSlots.date,
            travelClass:
              rawPlan.updatedSlots.travelClass ?? localBaseline.updatedSlots.travelClass,
            trainNo: rawPlan.updatedSlots.trainNo ?? localBaseline.updatedSlots.trainNo,
            trainName: rawPlan.updatedSlots.trainName ?? localBaseline.updatedSlots.trainName,
            companion: rawPlan.updatedSlots.companion ?? localBaseline.updatedSlots.companion
          };
        } catch {
          setCloudNotice("Groq unavailable - switched seamlessly to Local Mode for this turn.");
          rawPlan = localBaseline;
        }
      } else {
        rawPlan = localBaseline;
      }

      const guarded = applyPolicyGuard(rawPlan, req);
      setFailureCount(guarded.nextFailureCount);

      for (const note of guarded.interventions) {
        addTrace({
          engine: "policy",
          summary: note
        });
      }

      if (guarded.shouldSilenceVoice) {
        voice.cancelSpeech();
      }

      if (guarded.plan.globalCommand === "SLOWER") {
        voice.setSpeechRate(0.78);
      }

      const spokenOverride =
        guarded.plan.globalCommand === "REPEAT"
          ? lastSpokenRef.current
          : undefined;

      setSlots(guarded.plan.updatedSlots);
      setDisambiguationOptions(guarded.plan.disambiguationOptions);

      const finalSpoken = await runner.executePlan(guarded.plan, spokenOverride);
      if (finalSpoken) {
        lastSpokenRef.current = finalSpoken;
        setCaptionText(finalSpoken);
      }
    },
    [
      activeCaptcha,
      addTrace,
      agentMode,
      currentScreen,
      engineStatus.agentAvailable,
      failureCount,
      hpSeatsAvailable,
      popupOpen,
      runner,
      safeProfile,
      simulateLowConfidence,
      slots,
      voice
    ]
  );

  processTurnRef.current = processTurn;

  const submitDemoText = useCallback(
    (text: string) => {
      voice.cancelSpeech();
      void processTurn({
        transcript: text,
        confidence: simulateLowConfidence ? 0.42 : 1.0,
        ambientNoiseHigh: simulateHighNoise
      });
    },
    [processTurn, simulateHighNoise, simulateLowConfidence, voice]
  );

  useInactivity({
    currentScreen,
    slots,
    isListening: voice.isListening,
    isRunningSteps: runner.isRunningSteps,
    lastActivityAt,
    onPromptCheckIn: (text) => speakAndCaption(text),
    onSaveDraftAndPause: (text) => {
      saveDraft(slots, currentScreen);
      speakAndCaption(text);
    }
  });

  const handleSwitchSttMode = (mode: SttEngineMode) => {
    if (mode === "assemblyai" && !engineStatus.sttAvailable) {
      setCloudNotice("API key not set in .env - using Local Mode (Browser Web Speech)");
      setSttMode("web-speech");
      return;
    }
    setCloudNotice(null);
    setSttMode(mode);
  };

  const handleSwitchTtsMode = (mode: TtsEngineMode) => {
    if (mode === "assemblyai" && !engineStatus.ttsAvailable) {
      setCloudNotice("API key not set in .env - using Local Mode (Browser TTS)");
      setTtsMode("browser");
      return;
    }
    setCloudNotice(null);
    setTtsMode(mode);
  };

  const handleSwitchAgentMode = (mode: AgentEngineMode) => {
    if (mode === "groq" && !engineStatus.agentAvailable) {
      setCloudNotice("API key not set in .env - using Local Mode");
      setAgentMode("local");
      return;
    }
    setCloudNotice(null);
    setAgentMode(mode);
  };

  const handlePaymentSuccess = () => {
    playEarcon("success");
    const segments = findMatchingTrainSegments(slots.from, slots.to, slots.trainNo);
    const seg = segments[0];
    const trainNo = slots.trainNo ?? seg?.train.trainNo ?? "15004";
    const trainName = slots.trainName ?? seg?.train.trainName ?? "Chauri Chaura Express";
    const travelClass = slots.travelClass ?? "3A";
    const fromCode = slots.from ?? "GKP";
    const toCode = slots.to ?? "CNB";

    const fare = calculateDivyangjanFare({
      trainNo,
      travelClass,
      quota: slots.quota,
      concessionActive: slots.concessionActive,
      hasCompanion: Boolean(slots.companion),
      segmentFraction: seg?.segmentFraction ?? 1
    });

    const berths = allocateDivyangjanBerths(travelClass, Boolean(slots.companion));
    const pnr = String(Math.floor(2100000000 + Math.random() * 7800000000));

    const passengers: ConfirmedTicket["passengers"] = [
      {
        name: vault.passengerName,
        age: vault.age,
        gender: vault.gender,
        role: "Primary (Divyangjan)",
        coach: berths[0].coach,
        berthNo: berths[0].berthNo,
        berthType: berths[0].berthType
      }
    ];

    if (slots.companion && berths[1]) {
      const comp = vault.companions.find(
        (c) => c.name.toLowerCase() === slots.companion?.toLowerCase()
      );
      passengers.push({
        name: comp?.name ?? slots.companion,
        age: comp?.age ?? 21,
        gender: comp?.gender ?? "M",
        role: "Companion (Escort)",
        coach: berths[1].coach,
        berthNo: berths[1].berthNo,
        berthType: berths[1].berthType
      });
    }

    const ticket: ConfirmedTicket = {
      pnr,
      trainNo,
      trainName,
      fromCode,
      fromName: STATION_BY_CODE[fromCode]?.officialName ?? fromCode,
      toCode,
      toName: STATION_BY_CODE[toCode]?.officialName ?? toCode,
      departureTime: seg?.fromStop.departure ?? "23:15",
      arrivalTime: seg?.toStop.arrival ?? "11:30",
      date: slots.date ?? "2026-11-25",
      travelClass,
      quota: slots.quota,
      concessionActive: slots.concessionActive,
      passengers,
      fare,
      bookedAt: new Date().toISOString()
    };

    clearDraft();
    setConfirmedTicket(ticket);
    setCurrentScreen("TICKET");

    const berthSummary = passengers
      .map((p) => `${p.name} ${p.coach} ${p.berthNo} ${p.berthType}`)
      .join(", ");
    const confirmSpeech = `Booking confirmed! Your PNR is ${pnr
      .split("")
      .join(" ")}. Berths: ${berthSummary}.`;
    addTrace({
      engine: "local",
      summary: `Confirmed Mock PNR ${pnr} (${berthSummary})`,
      detail: `Paid Rs.${fare.totalPayable}`
    });
    window.setTimeout(() => {
      lastSpokenRef.current = confirmSpeech;
      setCaptionText(confirmSpeech);
      voice.speak(confirmSpeech);
    }, 150);
  };

  const getHeaderMeta = (): { title: string; subtitle?: string } => {
    const fromName = slots.from ? STATION_BY_CODE[slots.from]?.officialName : "ORIGIN";
    const toName = slots.to ? STATION_BY_CODE[slots.to]?.officialName : "DESTINATION";
    switch (currentScreen) {
      case "HOME":
        return { title: "IRCTC RAIL CONNECT" };
      case "SEARCH":
        return { title: "TRAIN SEARCH" };
      case "TRAIN_LIST":
      case "QUOTA_FALLBACK":
      case "CONFIRM_TRIP":
        return {
          title: `${fromName} TO ${toName}`,
          subtitle: slots.date ? `${slots.date} • ${slots.quota}` : undefined
        };
      case "PASSENGER":
        return {
          title: "PASSENGER DETAILS",
          subtitle: `${slots.from ?? "GKP"} To ${slots.to ?? "CNB"} | ${slots.date ?? "25 Nov 2026"}`
        };
      case "CAPTCHA":
        return { title: "REVIEW & CAPTCHA" };
      case "TICKET":
        return { title: "BOOKING CONFIRMED" };
      default:
        return { title: "IRCTC RAIL CONNECT" };
    }
  };

  const headerMeta = getHeaderMeta();

  const renderIrctcScreen = () => {
    switch (currentScreen) {
      case "HOME":
        return (
          <IrctcHomeScreen
            mockTalkBack={mockTalkBack}
            onOpenSearch={() => setCurrentScreen("SEARCH")}
            onSpeakMockTalkBack={(m) => voice.speak(m)}
          />
        );
      case "SEARCH":
        return (
          <IrctcSearchScreen
            slots={slots}
            highlightedField={runner.highlightedField}
            mockTalkBack={mockTalkBack}
            onTriggerSearch={() => setCurrentScreen("TRAIN_LIST")}
            onSpeakMockTalkBack={(m) => voice.speak(m)}
          />
        );
      case "TRAIN_LIST":
      case "QUOTA_FALLBACK":
      case "CONFIRM_TRIP":
        return (
          <IrctcTrainListScreen
            slots={slots}
            currentScreen={currentScreen}
            hpSeatsAvailable={hpSeatsAvailable}
            highlightedField={runner.highlightedField}
            onQuotaDecision={(accept) => submitDemoText(accept ? "Haan" : "Nahi")}
            onSelectTrainClass={(trainNo, trainName, cls: TravelClass) => {
              setSlots((prev) => ({ ...prev, trainNo, trainName, travelClass: cls }));
              setCurrentScreen("CONFIRM_TRIP");
            }}
            onProceedPassenger={() => setCurrentScreen("PASSENGER")}
          />
        );
      case "PASSENGER":
        return (
          <IrctcPassengerScreen
            slots={slots}
            vault={vault}
            highlightedField={runner.highlightedField}
            onContinueToCaptcha={() => {
              setActiveCaptcha(generateCaptchaCode(6));
              setCurrentScreen("CAPTCHA");
            }}
          />
        );
      case "CAPTCHA":
        return (
          <IrctcCaptchaScreen
            captchaCode={activeCaptcha ?? "A7K4M9"}
            highlightedField={runner.highlightedField}
            onRegenerate={() => setActiveCaptcha(generateCaptchaCode(6))}
            onManualVerify={() => setCurrentScreen("PAYMENT")}
          />
        );
      case "PAYMENT":
        return (
          <IrctcUpiPaymentScreen
            slots={slots}
            onPaymentSuccess={handlePaymentSuccess}
            onCancelPayment={() => setCurrentScreen("CAPTCHA")}
          />
        );
      case "TICKET":
        return confirmedTicket ? (
          <IrctcTicketScreen ticket={confirmedTicket} onStartOver={handleResetAll} />
        ) : null;
    }
  };

  return (
    <div className="studio-backdrop flex min-h-screen flex-col">
      {/* Studio Top Bar */}
      <header className="hidden h-12 shrink-0 items-center justify-between border-b border-studio-border bg-studio-bg/90 px-6 backdrop-blur lg:flex">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-saarthi-amber text-slate-950">
            <TrainFront className="h-4 w-4" aria-hidden="true" />
          </div>
          <span className="text-sm font-extrabold tracking-tight text-white">SAARTHI</span>
          <span className="text-slate-600">|</span>
          <span className="text-xs font-medium text-slate-400">
            Voice-First Divyangjan Booking Prototype for IRCTC Rail Connect
          </span>
        </div>
        <div className="flex items-center gap-3 font-mono text-[11px] text-slate-400">
          <span>HOLD SPACEBAR TO TALK</span>
          <span className="rounded border border-studio-border bg-studio-panel px-2 py-0.5 text-saarthi-amber">
            PORT 3000
          </span>
        </div>
      </header>

      <main className="relative flex flex-1 items-center justify-center p-2 lg:p-4">
        {/* Mobile-only Demo Lab Drawer Toggle */}
        <button
          type="button"
          onClick={() => setMobileLabOpen(true)}
          aria-label="Open Demo Lab and Inspector drawer"
          className="fixed right-3 top-3 z-40 inline-flex items-center gap-1.5 rounded-full border border-saarthi-amber/70 bg-studio-panel/95 px-3 py-1.5 text-xs font-bold text-saarthi-amber shadow-lg lg:hidden"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
          Demo Lab
        </button>

        <div className="mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-6 lg:grid-cols-[54%_46%]">
          {/* Left / Center Stage: Authentic Android IRCTC Replica + Saarthi Console */}
          <div className="flex items-center justify-center">
            <PhoneFrame
              blindfoldMode={blindfoldMode}
              isPaymentScreen={isPaymentScreen}
              mockTalkBack={mockTalkBack}
            >
              <div
                className={`relative flex flex-col overflow-hidden ${
                  isPaymentScreen ? "h-full" : "h-[60%]"
                }`}
              >
                {!isPaymentScreen && (
                  <IrctcHeader
                    title={headerMeta.title}
                    subtitle={headerMeta.subtitle}
                    showBack={currentScreen !== "HOME"}
                    mockTalkBack={mockTalkBack}
                    onBack={() => setCurrentScreen((p) => SCREEN_BACK_MAP[p] ?? "HOME")}
                    onSpeakMockTalkBack={(m) => voice.speak(m)}
                  />
                )}

                {renderIrctcScreen()}

                <IrctcPopupModal
                  open={popupOpen && currentScreen === "HOME"}
                  highlighted={runner.highlightedField === "popup"}
                  mockTalkBack={mockTalkBack}
                  onDismiss={() => setPopupOpen(false)}
                  onSpeakMockTalkBack={(m) => voice.speak(m)}
                />
              </div>

              <SaarthiOverlay
                visible={!isPaymentScreen}
                slots={slots}
                captionText={captionText}
                interimTranscript={voice.interimTranscript}
                isListening={voice.isListening}
                isSpeaking={voice.isSpeaking}
                rmsLevel={voice.rmsLevel}
                speechLang={voice.speechLang}
                speechRate={voice.speechRate}
                showTypedFallback={showTypedFallback || voice.micDeniedOrUnsupported}
                disambiguationOptions={disambiguationOptions}
                statusBanner={cloudNotice}
                onToggleLang={() =>
                  voice.setSpeechLang((prev) => (prev === "en-IN" ? "hi-IN" : "en-IN"))
                }
                onStartListening={() => void voice.startListening()}
                onStopListening={() => void voice.stopListening()}
                onSubmitText={submitDemoText}
                onToggleTypedFallback={() => setShowTypedFallback((p) => !p)}
              />
            </PhoneFrame>
          </div>

          {/* Right Stage (Desktop): Inspector & Demo Lab */}
          <div className="hidden h-[820px] max-h-[calc(100vh-5rem)] lg:block">
            <DemoLabPanel
              engineStatus={engineStatus}
              sttMode={sttMode}
              ttsMode={ttsMode}
              agentMode={agentMode}
              cloudNotice={cloudNotice}
              currentScreen={currentScreen}
              slots={slots}
              hpSeatsAvailable={hpSeatsAvailable}
              simulateHighNoise={simulateHighNoise}
              simulateLowConfidence={simulateLowConfidence}
              mockTalkBack={mockTalkBack}
              blindfoldMode={blindfoldMode}
              traceLogs={traceLogs}
              onSwitchSttMode={handleSwitchSttMode}
              onSwitchTtsMode={handleSwitchTtsMode}
              onSwitchAgentMode={handleSwitchAgentMode}
              onSubmitDemoUtterance={submitDemoText}
              onToggleHpSeats={() => setHpSeatsAvailable((p) => (p === 4 ? 0 : 4))}
              onToggleSimulateNoise={() => setSimulateHighNoise((p) => !p)}
              onToggleSimulateLowConf={() => setSimulateLowConfidence((p) => !p)}
              onToggleMockTalkBack={() => setMockTalkBack((p) => !p)}
              onToggleBlindfold={() => setBlindfoldMode((p) => !p)}
              onResetAll={handleResetAll}
            />
          </div>
        </div>

        {/* Mobile Slide-Up Drawer for Demo Lab */}
        {mobileLabOpen && (
          <div className="fixed inset-0 z-50 flex flex-col justify-end bg-black/75 lg:hidden">
            <div className="relative h-[82vh] w-full rounded-t-3xl bg-studio-panel p-2">
              <button
                type="button"
                onClick={() => setMobileLabOpen(false)}
                aria-label="Close Demo Lab drawer"
                className="absolute right-4 top-4 z-10 rounded-full bg-studio-inset p-2 text-slate-200"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
              <DemoLabPanel
                engineStatus={engineStatus}
                sttMode={sttMode}
                ttsMode={ttsMode}
                agentMode={agentMode}
                cloudNotice={cloudNotice}
                currentScreen={currentScreen}
                slots={slots}
                hpSeatsAvailable={hpSeatsAvailable}
                simulateHighNoise={simulateHighNoise}
                simulateLowConfidence={simulateLowConfidence}
                mockTalkBack={mockTalkBack}
                blindfoldMode={blindfoldMode}
                traceLogs={traceLogs}
                onSwitchSttMode={handleSwitchSttMode}
                onSwitchTtsMode={handleSwitchTtsMode}
                onSwitchAgentMode={handleSwitchAgentMode}
                onSubmitDemoUtterance={(t) => {
                  submitDemoText(t);
                  setMobileLabOpen(false);
                }}
                onToggleHpSeats={() => setHpSeatsAvailable((p) => (p === 4 ? 0 : 4))}
                onToggleSimulateNoise={() => setSimulateHighNoise((p) => !p)}
                onToggleSimulateLowConf={() => setSimulateLowConfidence((p) => !p)}
                onToggleMockTalkBack={() => setMockTalkBack((p) => !p)}
                onToggleBlindfold={() => setBlindfoldMode((p) => !p)}
                onResetAll={handleResetAll}
              />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
