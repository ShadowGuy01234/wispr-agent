import assert from "node:assert/strict";
import {
  DEFAULT_PASSENGER_VAULT,
  allocateDivyangjanBerths,
  calculateDivyangjanFare,
  maskDisabilityId
} from "../../../../shared/fareRules";
import { findMatchingTrainSegments } from "../../../../shared/railwayData";
import type { AgentTurnRequest, BookingSlots } from "../../../../shared/types";
import { formatCaptchaPhonetic, parseSpokenCaptcha } from "../captcha";
import { planLocalTurn } from "../localPlanner";
import { applyPolicyGuard } from "../policyGuard";

const EMPTY_SLOTS: BookingSlots = {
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

function makeRequest(overrides: Partial<AgentTurnRequest>): AgentTurnRequest {
  return {
    transcript: "",
    confidence: 1.0,
    ambientNoiseHigh: false,
    currentScreen: "HOME",
    popupOpen: true,
    slots: { ...EMPTY_SLOTS },
    hpSeatsAvailable: 4,
    quotaChangeConfirmed: false,
    activeCaptcha: null,
    failureCount: 0,
    safeProfile: {
      passengerName: "Anurag",
      hasDisabilityId: true,
      maskedDisabilityLast4: "4821",
      savedCompanions: ["Saksham"]
    },
    ...overrides
  };
}

// 1. Golden Chauri Chaura self-correction sentence
{
  const req = makeRequest({
    transcript:
      "Book a 3rd AC disability ticket on the Chauri Chaura Express from Gorakhpur to Kanpur for November 24th, wait no, make it November 25th, and add Saksham as my companion."
  });
  const res = applyPolicyGuard(planLocalTurn(req), req);
  assert.equal(res.plan.updatedSlots.from, "GKP");
  assert.equal(res.plan.updatedSlots.to, "CNB");
  assert.equal(res.plan.updatedSlots.date, "2026-11-25");
  assert.equal(res.plan.updatedSlots.trainNo, "15004");
  assert.equal(res.plan.updatedSlots.travelClass, "3A");
  assert.equal(res.plan.updatedSlots.quota, "HP");
  assert.equal(res.plan.updatedSlots.companion, "Saksham");
  assert.ok(res.plan.steps.some((s) => s.action === "DISMISS_POPUP"));
  assert.ok(res.plan.steps.some((s) => s.action === "ASK_CONFIRMATION"));
  assert.equal(res.plan.needsConfirmation, true);
}

// 2. Hinglish numbers + cityGroup routing ("Lucknow se Mumbai teen AC pachees November")
{
  const req = makeRequest({
    transcript: "Lucknow se Mumbai teen AC pachees November"
  });
  const res = applyPolicyGuard(planLocalTurn(req), req);
  assert.equal(res.plan.updatedSlots.from, "LKO");
  assert.equal(res.plan.updatedSlots.to, "LTT");
  assert.equal(res.plan.updatedSlots.travelClass, "3A");
  assert.equal(res.plan.updatedSlots.date, "2026-11-25");
  assert.ok(
    res.plan.updatedSlots.trainNo === "22537" ||
      res.plan.updatedSlots.trainNo === "12541" ||
      res.plan.updatedSlots.trainNo === "12533"
  );
}

// 3. Phonetic fuzzy match ("chori chora" -> Chauri Chaura Express 15004)
{
  const req = makeRequest({
    transcript: "chori chora se gorakhpur to kanpur 25 nov sleeper"
  });
  const res = applyPolicyGuard(planLocalTurn(req), req);
  assert.equal(res.plan.updatedSlots.trainNo, "15004");
  assert.equal(res.plan.updatedSlots.travelClass, "SL");
}

// 4. 0-seat Divyangjan fallback & explicit yes
{
  const req1 = makeRequest({
    transcript: "Gorakhpur se Kanpur 25 November Chauri Chaura 3rd AC disability",
    hpSeatsAvailable: 0
  });
  const res1 = applyPolicyGuard(planLocalTurn(req1), req1);
  assert.ok(res1.plan.steps.some((s) => s.action === "REQUEST_QUOTA_FALLBACK"));
  assert.equal(res1.plan.updatedSlots.quota, "HP");

  const req2 = makeRequest({
    transcript: "Haan",
    currentScreen: "QUOTA_FALLBACK",
    popupOpen: false,
    slots: res1.plan.updatedSlots,
    hpSeatsAvailable: 0
  });
  const res2 = applyPolicyGuard(planLocalTurn(req2), req2);
  assert.ok(res2.plan.steps.some((s) => s.action === "APPLY_QUOTA_CHANGE"));
  assert.equal(res2.plan.updatedSlots.quota, "GN");
  assert.equal(res2.plan.updatedSlots.concessionActive, true);
}

// 5. Vande Bharat Divyangjan Guardrail
{
  const req = makeRequest({
    transcript: "Vande Bharat disability ticket Gorakhpur se Lucknow 25 November CC"
  });
  const res = applyPolicyGuard(planLocalTurn(req), req);
  assert.ok(res.interventions.length > 0);
  assert.ok(!res.plan.steps.some((s) => s.action === "ASK_CONFIRMATION"));
}

// 6. Tatkal Divyangjan Guardrail
{
  const req = makeRequest({
    transcript: "Tatkal disability ticket Gorakhpur se Kanpur 25 November 3A"
  });
  const res = applyPolicyGuard(planLocalTurn(req), req);
  assert.ok(res.interventions.length > 0);
  assert.ok(!res.plan.steps.some((s) => s.action === "ASK_CONFIRMATION"));
}

// 7. Mid-flow confirmation correction ("nahi, sleeper kar do")
{
  const req = makeRequest({
    transcript: "nahi, sleeper kar do",
    currentScreen: "CONFIRM_TRIP",
    popupOpen: false,
    slots: {
      from: "GKP",
      to: "CNB",
      date: "2026-11-25",
      trainNo: "15004",
      trainName: "Chauri Chaura Express",
      travelClass: "3A",
      quota: "HP",
      concessionActive: true,
      companion: "Saksham"
    }
  });
  const res = applyPolicyGuard(planLocalTurn(req), req);
  assert.equal(res.plan.updatedSlots.travelClass, "SL");
  assert.equal(res.plan.updatedSlots.companion, "Saksham");
  assert.ok(res.plan.steps.some((s) => s.action === "ASK_CONFIRMATION"));
}

// 8. Phonetic CAPTCHA verification
{
  const code = "A7K4M9";
  assert.ok(formatCaptchaPhonetic(code).includes("A for Apple"));
  assert.equal(parseSpokenCaptcha("A for Apple, 7, K for Kite, 4, M for Mango, 9"), code);

  const req = makeRequest({
    transcript: "A for Apple 7 K for Kite 4 M for Mango 9",
    currentScreen: "CAPTCHA",
    popupOpen: false,
    activeCaptcha: code
  });
  const res = applyPolicyGuard(planLocalTurn(req), req);
  assert.ok(res.plan.steps.some((s) => s.action === "VERIFY_CAPTCHA"));
  assert.ok(res.plan.steps.some((s) => s.action === "HANDOFF_UPI_PAYMENT"));
  assert.equal(res.shouldSilenceVoice, true);
}

// 9. 3-strike noise & low confidence escalation
{
  const req1 = makeRequest({ transcript: "garbled", confidence: 0.42, ambientNoiseHigh: true, failureCount: 0 });
  const r1 = applyPolicyGuard(planLocalTurn(req1), req1);
  assert.equal(r1.nextFailureCount, 1);
  assert.ok(r1.plan.speakText.includes("background noise"));

  const req2 = makeRequest({ transcript: "garbled", confidence: 0.42, failureCount: 1 });
  const r2 = applyPolicyGuard(planLocalTurn(req2), req2);
  assert.equal(r2.nextFailureCount, 2);

  const req3 = makeRequest({ transcript: "garbled", confidence: 0.42, failureCount: 2 });
  const r3 = applyPolicyGuard(planLocalTurn(req3), req3);
  assert.equal(r3.nextFailureCount, 3);
  assert.ok(r3.plan.steps.some((s) => s.action === "OPEN_TYPED_FALLBACK"));
}

// 10. Global commands
{
  const req = makeRequest({ transcript: "dheere bolo", currentScreen: "SEARCH", popupOpen: false });
  const r = applyPolicyGuard(planLocalTurn(req), req);
  assert.equal(r.plan.globalCommand, "SLOWER");
}

// 11. Fare rules, vault masking, berth allocation & multi-turn E2E sequence
{
  const masked = maskDisabilityId(DEFAULT_PASSENGER_VAULT.railwayDisabilityId);
  assert.equal(masked.masked, "XXXXXXX4821");
  assert.equal(masked.last4, "4821");

  const fare3A = calculateDivyangjanFare({
    trainNo: "15004",
    travelClass: "3A",
    quota: "HP",
    concessionActive: true,
    hasCompanion: true,
    segmentFraction: 1
  });
  assert.equal(fare3A.discountPercent, 75);
  assert.equal(fare3A.totalPayable, 546);

  const fare2A = calculateDivyangjanFare({
    trainNo: "15004",
    travelClass: "2A",
    quota: "HP",
    concessionActive: true,
    hasCompanion: false,
    segmentFraction: 1
  });
  assert.equal(fare2A.discountPercent, 50);

  const berths = allocateDivyangjanBerths("3A", true);
  assert.equal(berths[0].berthType, "Lower Berth");
  assert.equal(berths[1].berthType, "Middle Berth");

  assert.ok(findMatchingTrainSegments("LKO", "LTT").length >= 2);
}

// 12. Smart natural-language class, quota, compound date & reversed route parsing
{
  const cases: Array<{ text: string; expectedClass: string; expectedQuota?: string }> = [
    { text: "Book a third A.C. handicap ticket from Gorakhpur Junction to Kanpur tomorrow", expectedClass: "3A", expectedQuota: "HP" },
    { text: "three tier AC ticket to Kanpur from Gorakhpur November twenty fifth", expectedClass: "3A" },
    { text: "3rd AC economy from Gorakhpur to Delhi 25 Nov", expectedClass: "3E" },
    { text: "second tier AC Gorakhpur to Kanpur 25 Nov", expectedClass: "2A" },
    { text: "first class AC Gorakhpur to Kanpur 25 Nov", expectedClass: "1A" },
    { text: "sleeper class Gorakhpur to Kanpur 25 Nov", expectedClass: "SL" },
    { text: "AC chair car Gorakhpur to Lucknow 25 Nov", expectedClass: "CC" },
    { text: "second seating Lucknow to Delhi 25 Nov", expectedClass: "2S" }
  ];

  for (const c of cases) {
    const req = makeRequest({ transcript: c.text });
    const res = applyPolicyGuard(planLocalTurn(req), req);
    assert.equal(res.plan.updatedSlots.travelClass, c.expectedClass, `Failed class on: ${c.text}`);
    if (c.expectedQuota) {
      assert.equal(res.plan.updatedSlots.quota, c.expectedQuota, `Failed quota on: ${c.text}`);
    }
  }

  const reqDate = makeRequest({ transcript: "third ac to Kanpur from Gorakhpur November twenty fifth" });
  const resDate = applyPolicyGuard(planLocalTurn(reqDate), reqDate);
  assert.equal(resDate.plan.updatedSlots.from, "GKP");
  assert.equal(resDate.plan.updatedSlots.to, "CNB");
  assert.equal(resDate.plan.updatedSlots.date, "2026-11-25");
}

console.log("All 12 Hinglish/English NLU, Fare, Vault & Policy Guard tests passed!");
