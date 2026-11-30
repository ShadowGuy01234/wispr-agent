const ALLOWED_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export const PHONETIC_MAP: Record<string, string> = {
  A: "A for Apple",
  B: "B for Ball",
  C: "C for Cat",
  D: "D for Dog",
  E: "E for Elephant",
  F: "F for Fish",
  G: "G for Grapes",
  H: "H for Hat",
  J: "J for Jug",
  K: "K for Kite",
  M: "M for Mango",
  N: "N for Nest",
  P: "P for Parrot",
  Q: "Q for Queen",
  R: "R for Rose",
  S: "S for Sun",
  T: "T for Tiger",
  U: "U for Umbrella",
  V: "V for Van",
  W: "W for Watch",
  X: "X for X-ray",
  Y: "Y for Yak",
  Z: "Z for Zebra"
};

const SPOKEN_WORDS_TO_CHAR: Record<string, string> = {
  apple: "A",
  ball: "B",
  boy: "B",
  cat: "C",
  dog: "D",
  elephant: "E",
  fish: "F",
  grapes: "G",
  hat: "H",
  jug: "J",
  kite: "K",
  mango: "M",
  nest: "N",
  parrot: "P",
  queen: "Q",
  rose: "R",
  sun: "S",
  tiger: "T",
  umbrella: "U",
  van: "V",
  watch: "W",
  "x-ray": "X",
  xray: "X",
  yak: "Y",
  zebra: "Z",
  two: "2",
  do: "2",
  three: "3",
  teen: "3",
  four: "4",
  chaar: "4",
  char: "4",
  five: "5",
  paanch: "5",
  panch: "5",
  six: "6",
  chhah: "6",
  chhe: "6",
  seven: "7",
  saat: "7",
  eight: "8",
  aath: "8",
  nine: "9",
  nau: "9"
};

export function generateCaptchaCode(length = 6): string {
  let code = "";
  for (let i = 0; i < length; i++) {
    const idx = Math.floor(Math.random() * ALLOWED_CHARS.length);
    code += ALLOWED_CHARS[idx];
  }
  return code;
}

export function formatCaptchaPhonetic(code: string): string {
  return code
    .toUpperCase()
    .split("")
    .map((ch) => PHONETIC_MAP[ch] ?? ch)
    .join(", ");
}

/**
 * Parses spoken CAPTCHA replies like "A for Apple, 7, K for Kite, 4, M for Mango, 9"
 * or raw "A7K4M9" into "A7K4M9".
 */
export function parseSpokenCaptcha(transcript: string): string {
  const cleaned = transcript
    .toLowerCase()
    .replace(/[,.;:!?]/g, " ")
    .replace(/\bfor\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) return "";

  const tokens = cleaned.split(" ");
  const chars: string[] = [];

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    if (tok in SPOKEN_WORDS_TO_CHAR) {
      // If user said "a for apple", avoid duplicating "A" when next word is "apple"
      if (chars.length > 0 && chars[chars.length - 1] === SPOKEN_WORDS_TO_CHAR[tok]) {
        continue;
      }
      chars.push(SPOKEN_WORDS_TO_CHAR[tok]);
      continue;
    }

    // Handle single letters or multi-char code chunks like "a7k4m9"
    for (const ch of tok.toUpperCase()) {
      if (/[A-Z0-9]/.test(ch)) {
        chars.push(ch);
      }
    }
  }

  return chars.join("");
}
