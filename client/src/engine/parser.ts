import { STATION_BY_CODE } from "@shared/railwayData";
import type {
  BookingSlots,
  GlobalCommandType,
  StationRecord,
  TrainRecord
} from "@shared/types";
import { matchStationPhrase, matchTrainPhrase } from "./fuzzyMatch";
import {
  extractClassFromClause,
  extractQuotaFromClause,
  normalizeText,
  parseDateFromClause
} from "./normalizer";

export interface ParsedUtterance {
  updatedSlots: BookingSlots;
  globalCommand: GlobalCommandType | null;
  polarity: "YES" | "NO" | "NEUTRAL";
  hasSelfCorrection: boolean;
  disambiguationStations: StationRecord[];
  disambiguationTrains: TrainRecord[];
  hasBookingIntent: boolean;
}

const REPAIR_MARKER_REGEX =
  /\b(?:wait\s+no|no\s+wait|nahi\s+nahi|nahi|matlab|i\s+mean|galti\s+se|sorry|actually|change\s+it\s+to|make\s+it)\b/i;

export function detectGlobalCommand(rawText: string): GlobalCommandType | null {
  const norm = normalizeText(rawText).replace(/,/g, " ").trim();
  if (!norm) return null;

  if (
    /\b(start over|reset|new booking|shuru se|naye sire se|dobara shuru)\b/.test(norm)
  ) {
    return "START_OVER";
  }
  if (/\b(repeat|say again|pardon|dobara bolo|phir se bolo|kya bola)\b/.test(norm)) {
    return "REPEAT";
  }
  if (/\b(go back|previous|peeche jao|wapas jao|pichla)\b/.test(norm) || norm === "back") {
    return "GO_BACK";
  }
  if (/\b(cancel|abort|band karo|cancel karo|ruko)\b/.test(norm) || norm === "stop") {
    return "CANCEL";
  }
  if (
    /\b(slower|speak slowly|slow down|dheere bolo|aaram se bolo|slow bolo)\b/.test(
      norm
    )
  ) {
    return "SLOWER";
  }
  if (/\b(help|what can i say|madad|kya bolna hai|guide karo)\b/.test(norm)) {
    return "HELP";
  }

  return null;
}

export function classifyAffirmativeNegative(rawText: string): "YES" | "NO" | "NEUTRAL" {
  const norm = normalizeText(rawText).replace(/,/g, " ").trim();
  if (!norm) return "NEUTRAL";

  // If sentence contains a slot repair after "nahi", treat as correction rather than bare NO
  const words = norm.split(" ").filter(Boolean);
  if (
    words.length <= 4 &&
    /\b(haan|ha|han|yes|yeah|yep|theek hai|thik hai|ok|okay|sahi hai|bilkul|ji|confirm|proceed|kar do)\b/.test(
      norm
    ) &&
    !/\b(nahi|no|mat)\b/.test(norm)
  ) {
    return "YES";
  }

  if (
    words.length <= 4 &&
    /\b(nahi|na|no|nope|mat karo|galat)\b/.test(norm)
  ) {
    return "NO";
  }

  return "NEUTRAL";
}

function extractRouteFromClause(clause: string): {
  from?: string;
  to?: string;
  ambiguousStations: StationRecord[];
} {
  const cleaned = clause.replace(/,/g, " ").replace(/\s+/g, " ").trim();
  const ambiguousStations: StationRecord[] = [];

  // Pattern 1: "from X to Y"
  const stopWords =
    "for|on|in|by|at|add|with|and|date|today|tomorrow|kal|aaj|parso|nov|november|dec|december|jan|january|feb|february|mar|march|apr|april|may|jun|june|jul|july|aug|august|sep|september|oct|october|third|second|first|sleeper|chair|executive|tatkal|disability|divyang|general|\\d";
  const fromToMatch = cleaned.match(
    new RegExp(`\\bfrom\\s+([a-z0-9\\s]{2,28}?)\\s+to\\s+([a-z0-9\\s]{2,28}?)(?=\\s+(?:${stopWords})|$)`)
  );
  if (fromToMatch) {
    const fRes = matchStationPhrase(fromToMatch[1]);
    const tRes = matchStationPhrase(fromToMatch[2]);
    if (fRes.ambiguousWith.length) ambiguousStations.push(...fRes.ambiguousWith);
    if (tRes.ambiguousWith.length) ambiguousStations.push(...tRes.ambiguousWith);
    return {
      from: fRes.best?.code,
      to: tRes.best?.code,
      ambiguousStations
    };
  }

  // Pattern 1b: Reversed "to Y from X"
  const toFromMatch = cleaned.match(
    new RegExp(`\\bto\\s+([a-z0-9\\s]{2,28}?)\\s+from\\s+([a-z0-9\\s]{2,28}?)(?=\\s+(?:${stopWords})|$)`)
  );
  if (toFromMatch) {
    const tRes = matchStationPhrase(toFromMatch[1]);
    const fRes = matchStationPhrase(toFromMatch[2]);
    if (fRes.ambiguousWith.length) ambiguousStations.push(...fRes.ambiguousWith);
    if (tRes.ambiguousWith.length) ambiguousStations.push(...tRes.ambiguousWith);
    if (fRes.best || tRes.best) {
      return {
        from: fRes.best?.code,
        to: tRes.best?.code,
        ambiguousStations
      };
    }
  }

  // Pattern 2: Hinglish "X se Y"
  const seMatch = cleaned.match(
    /\b([a-z0-9\s]{2,26}?)\s+se\s+([a-z0-9\s]{2,26}?)(?=\s+(?:tak|ke|jaana|jana|ki|ka|mein|for|on|in|add|with|teen|do|ek|sleeper|3a|2a|1a|cc|sl|ac|disability|divyang|tatkal|general|\d)|$)/
  );
  if (seMatch) {
    // Strip leading filler words from origin chunk
    const originCandidate = seMatch[1]
      .replace(/^(?:mujhe|main|mein|hum|ham|train|ticket|book|karo|from)\s+/g, "")
      .trim();
    const fRes = matchStationPhrase(originCandidate);
    const tRes = matchStationPhrase(seMatch[2]);
    if (fRes.ambiguousWith.length) ambiguousStations.push(...fRes.ambiguousWith);
    if (tRes.ambiguousWith.length) ambiguousStations.push(...tRes.ambiguousWith);
    if (fRes.best || tRes.best || ambiguousStations.length) {
      return {
        from: fRes.best?.code,
        to: tRes.best?.code,
        ambiguousStations
      };
    }
  }

  // Pattern 3: "<Origin> to <Destination>" (without "from")
  const bareToMatch = cleaned.match(
    /\b([a-z]{3,16}(?:\s+[a-z]{2,12})?)\s+to\s+([a-z]{3,16}(?:\s+[a-z]{2,12})?)\b/
  );
  if (bareToMatch && !/\b(make it|change it)\b/.test(bareToMatch[1])) {
    const fRes = matchStationPhrase(bareToMatch[1]);
    const tRes = matchStationPhrase(bareToMatch[2]);
    if (fRes.best && tRes.best) {
      return { from: fRes.best.code, to: tRes.best.code, ambiguousStations };
    }
  }

  // Pattern 4: Single direction hints ("from Gorakhpur", "Gorakhpur se", "to Kanpur", "Kanpur jaana hai")
  const singleFrom = cleaned.match(/\bfrom\s+([a-z0-9\s]{2,22})$|\b([a-z0-9\s]{2,22})\s+se\b/);
  if (singleFrom) {
    const candidate = (singleFrom[1] || singleFrom[2] || "").trim();
    const fRes = matchStationPhrase(candidate);
    if (fRes.ambiguousWith.length) ambiguousStations.push(...fRes.ambiguousWith);
    if (fRes.best) return { from: fRes.best.code, ambiguousStations };
  }

  const singleTo = cleaned.match(/\bto\s+([a-z0-9\s]{2,22})$|\b([a-z0-9\s]{2,22})\s+(?:jaana|jana)\b/);
  if (singleTo) {
    const candidate = (singleTo[1] || singleTo[2] || "").trim();
    const tRes = matchStationPhrase(candidate);
    if (tRes.ambiguousWith.length) ambiguousStations.push(...tRes.ambiguousWith);
    if (tRes.best) return { to: tRes.best.code, ambiguousStations };
  }

  return { ambiguousStations };
}

function extractCompanionFromClause(
  clause: string,
  savedCompanions: string[]
): string | null | undefined {
  const cleaned = clause.replace(/,/g, " ").trim();

  if (/\b(no companion|akela|akele|without companion|remove companion)\b/.test(cleaned)) {
    return null;
  }

  for (const name of savedCompanions) {
    const escaped = name.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (new RegExp(`\\b${escaped}\\b`, "i").test(cleaned)) {
      return name;
    }
  }

  const addMatch = cleaned.match(
    /\b(?:add|with|saath\s+mein|saath|companion)\s+([a-z]{2,18})(?:\s+as\s+(?:my\s+)?companion)?\b/
  );
  if (addMatch) {
    const candidate = addMatch[1];
    const ignored = new Set(["my", "me", "a", "the", "companion", "ticket", "seat"]);
    if (!ignored.has(candidate)) {
      return candidate.charAt(0).toUpperCase() + candidate.slice(1);
    }
  }

  return undefined;
}

export function parseBookingUtterance(
  rawText: string,
  currentSlots: BookingSlots,
  savedCompanions: string[],
  referenceDate: Date = new Date()
): ParsedUtterance {
  const globalCommand = detectGlobalCommand(rawText);
  const polarity = classifyAffirmativeNegative(rawText);
  const normalized = normalizeText(rawText);

  if (globalCommand) {
    return {
      updatedSlots: { ...currentSlots },
      globalCommand,
      polarity,
      hasSelfCorrection: false,
      disambiguationStations: [],
      disambiguationTrains: [],
      hasBookingIntent: false
    };
  }

  const clauses = normalized
    .split(REPAIR_MARKER_REGEX)
    .map((c) => c.trim())
    .filter(Boolean);

  const hasSelfCorrection = clauses.length > 1;
  let merged: BookingSlots = { ...currentSlots };
  let disambiguationStations: StationRecord[] = [];
  let disambiguationTrains: TrainRecord[] = [];
  let hasBookingIntent = false;

  for (const clause of clauses) {
    const route = extractRouteFromClause(clause);
    if (route.ambiguousStations.length > 0) {
      disambiguationStations = route.ambiguousStations;
    }
    if (route.from && STATION_BY_CODE[route.from]) {
      merged.from = route.from;
      hasBookingIntent = true;
    }
    if (route.to && STATION_BY_CODE[route.to]) {
      merged.to = route.to;
      hasBookingIntent = true;
    }

    // If user is answering a single missing station question (no preposition, short phrase)
    if (!route.from && !route.to && clauses.length === 1) {
      const bareWords = clause.replace(/,/g, " ").trim().split(/\s+/);
      if (bareWords.length <= 3) {
        const bareStation = matchStationPhrase(clause);
        if (bareStation.ambiguousWith.length > 0) {
          disambiguationStations = bareStation.ambiguousWith;
        } else if (bareStation.best) {
          if (!merged.from) {
            merged.from = bareStation.best.code;
            hasBookingIntent = true;
          } else if (!merged.to && bareStation.best.code !== merged.from) {
            merged.to = bareStation.best.code;
            hasBookingIntent = true;
          }
        }
      }
    }

    const parsedDate = parseDateFromClause(clause, referenceDate);
    if (parsedDate) {
      merged.date = parsedDate;
      hasBookingIntent = true;
    }

    const parsedClass = extractClassFromClause(clause);
    if (parsedClass) {
      merged.travelClass = parsedClass;
      hasBookingIntent = true;
    }

    const quotaInfo = extractQuotaFromClause(clause);
    if (quotaInfo.quota) {
      merged.quota = quotaInfo.quota;
      if (quotaInfo.explicitConcession) {
        merged.concessionActive = true;
      }
      hasBookingIntent = true;
    }

    const trainRes = matchTrainPhrase(clause);
    if (trainRes.ambiguousWith.length > 0) {
      disambiguationTrains = trainRes.ambiguousWith;
    } else if (trainRes.best) {
      merged.trainNo = trainRes.best.trainNo;
      merged.trainName = trainRes.best.trainName;
      hasBookingIntent = true;
    }

    const comp = extractCompanionFromClause(clause, savedCompanions);
    if (comp !== undefined) {
      merged.companion = comp;
      hasBookingIntent = true;
    }
  }

  return {
    updatedSlots: merged,
    globalCommand: null,
    polarity,
    hasSelfCorrection,
    disambiguationStations,
    disambiguationTrains,
    hasBookingIntent
  };
}
