import { SEEDED_STATIONS, SEEDED_TRAINS } from "@shared/railwayData";
import type { StationRecord, TrainRecord } from "@shared/types";
import { normalizeText } from "./normalizer";

/**
 * Collapses common Indian English / Eastern UP / Bhojpuri phonetic variations
 * e.g. "chori chora" -> "cori cora" matching "chauri chaura" -> "cori cora".
 */
export function phoneticFold(input: string): string {
  let s = normalizeText(input);
  s = s
    .replace(/sh/g, "s")
    .replace(/ch/g, "c")
    .replace(/ph/g, "f")
    .replace(/[vw]/g, "b")
    .replace(/kh/g, "k")
    .replace(/gh/g, "g")
    .replace(/bh/g, "b")
    .replace(/dh/g, "d")
    .replace(/th/g, "t")
    .replace(/au|ou/g, "o")
    .replace(/ee|ei|iy/g, "i")
    .replace(/oo|uu/g, "u")
    .replace(/aa/g, "a")
    .replace(/([a-z])\1+/g, "$1")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return s;
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const prev = new Array<number>(b.length + 1);
  const curr = new Array<number>(b.length + 1);

  for (let j = 0; j <= b.length; j++) {
    prev[j] = j;
  }

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= b.length; j++) {
      prev[j] = curr[j];
    }
  }

  return prev[b.length];
}

export function similarityScore(rawQuery: string, rawTarget: string): number {
  const qNorm = normalizeText(rawQuery);
  const tNorm = normalizeText(rawTarget);
  if (!qNorm || !tNorm) return 0;
  if (qNorm === tNorm) return 1.0;

  const qFold = phoneticFold(qNorm);
  const tFold = phoneticFold(tNorm);
  if (!qFold || !tFold) return 0;
  if (qFold === tFold) return 0.98;

  const rawMax = Math.max(qNorm.length, tNorm.length);
  const rawScore = 1 - levenshtein(qNorm, tNorm) / rawMax;

  const foldMax = Math.max(qFold.length, tFold.length);
  const foldScore = 1 - levenshtein(qFold, tFold) / foldMax;

  return Math.max(rawScore, foldScore * 0.97);
}

export interface FuzzyMatchResult<T> {
  best: T | null;
  bestScore: number;
  ambiguousWith: T[];
}

function generateNgrams(phrase: string, minN = 1, maxN = 4): string[] {
  const words = normalizeText(phrase)
    .replace(/,/g, " ")
    .split(" ")
    .filter(Boolean);
  const grams = new Set<string>();
  if (words.length > 0) {
    grams.add(words.join(" "));
  }
  for (let n = minN; n <= Math.min(maxN, words.length); n++) {
    for (let i = 0; i <= words.length - n; i++) {
      grams.add(words.slice(i, i + n).join(" "));
    }
  }
  return Array.from(grams);
}

export function matchStationPhrase(phrase: string): FuzzyMatchResult<StationRecord> {
  const cleaned = normalizeText(phrase).replace(/,/g, " ").trim();
  if (!cleaned) {
    return { best: null, bestScore: 0, ambiguousWith: [] };
  }

  const grams = generateNgrams(cleaned, 1, 3);
  const scored: Array<{ station: StationRecord; score: number }> = [];

  for (const station of SEEDED_STATIONS) {
    let maxStationScore = 0;
    const candidates = [station.code, station.officialName, ...station.aliases];

    for (const gram of grams) {
      if (gram.length < 2) continue;
      for (const alias of candidates) {
        const s = similarityScore(gram, alias);
        if (s > maxStationScore) {
          maxStationScore = s;
        }
      }
    }

    scored.push({ station, score: maxStationScore });
  }

  scored.sort((a, b) => b.score - a.score);
  const top = scored[0];
  const second = scored[1];

  if (!top || top.score < 0.75) {
    return { best: null, bestScore: top?.score ?? 0, ambiguousWith: [] };
  }

  // Exact canonical code or exact alias match beats partial fuzzy competitors
  if (
    top.score >= 0.99 &&
    second &&
    second.score < 0.99
  ) {
    return { best: top.station, bestScore: top.score, ambiguousWith: [] };
  }

  if (
    second &&
    second.score >= 0.75 &&
    top.score - second.score < 0.1 &&
    top.station.code !== second.station.code
  ) {
    return {
      best: null,
      bestScore: top.score,
      ambiguousWith: [top.station, second.station]
    };
  }

  if (top.score >= 0.78) {
    return { best: top.station, bestScore: top.score, ambiguousWith: [] };
  }

  return { best: null, bestScore: top.score, ambiguousWith: [] };
}

export function matchTrainPhrase(phrase: string): FuzzyMatchResult<TrainRecord> {
  const cleaned = normalizeText(phrase).replace(/,/g, " ").trim();
  if (!cleaned) {
    return { best: null, bestScore: 0, ambiguousWith: [] };
  }

  const grams = generateNgrams(cleaned, 1, 4);
  const scored: Array<{ train: TrainRecord; score: number }> = [];

  for (const train of SEEDED_TRAINS) {
    let maxTrainScore = 0;
    const candidates = [train.trainNo, train.trainName, ...train.aliases];

    for (const gram of grams) {
      if (gram.length < 3) continue;
      for (const alias of candidates) {
        const s = similarityScore(gram, alias);
        if (s > maxTrainScore) {
          maxTrainScore = s;
        }
      }
    }

    scored.push({ train, score: maxTrainScore });
  }

  scored.sort((a, b) => b.score - a.score);
  const top = scored[0];
  const second = scored[1];

  if (!top || top.score < 0.75) {
    return { best: null, bestScore: top?.score ?? 0, ambiguousWith: [] };
  }

  if (top.score >= 0.98 && (!second || second.score < 0.95)) {
    return { best: top.train, bestScore: top.score, ambiguousWith: [] };
  }

  if (
    second &&
    second.score >= 0.75 &&
    top.score - second.score < 0.1 &&
    top.train.trainNo !== second.train.trainNo
  ) {
    return {
      best: null,
      bestScore: top.score,
      ambiguousWith: [top.train, second.train]
    };
  }

  if (top.score >= 0.78) {
    return { best: top.train, bestScore: top.score, ambiguousWith: [] };
  }

  return { best: null, bestScore: top.score, ambiguousWith: [] };
}
