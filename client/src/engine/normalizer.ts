import type { QuotaCode, TravelClass } from "@shared/types";

const DEVANAGARI_REPLACEMENTS: Array<[RegExp, string]> = [
  [/गोरखपुर/g, " gorakhpur "],
  [/कानपुर/g, " kanpur "],
  [/लखनऊ/g, " lucknow "],
  [/नई\s*दिल्ली/g, " new delhi "],
  [/दिल्ली/g, " delhi "],
  [/आनंद\s*विहार/g, " anand vihar "],
  [/मुंबई/g, " mumbai "],
  [/वाराणसी/g, " varanasi "],
  [/बनारस/g, " banaras "],
  [/प्रयागराज/g, " prayagraj "],
  [/चौरी\s*चौरा/g, " chauri chaura "],
  [/गोरखधाम/g, " gorakhdham "],
  [/वैशाली/g, " vaishali "],
  [/कुशीनगर/g, " kushinagar "],
  [/वंदे\s*भारत/g, " vande bharat "],
  [/पुष्पक/g, " pushpak "],
  [/गोमती/g, " gomti "],
  [/जनवरी/g, " january "],
  [/फरवरी/g, " february "],
  [/मार्च/g, " march "],
  [/अप्रैल/g, " april "],
  [/मई/g, " may "],
  [/जून/g, " june "],
  [/जुलाई/g, " july "],
  [/अगस्त/g, " august "],
  [/सितंबर|सितम्बर/g, " september "],
  [/अक्टूबर/g, " october "],
  [/नवंबर|नवम्बर/g, " november "],
  [/दिसंबर|दिसम्बर/g, " december "],
  [/एसी/g, " ac "],
  [/स्लीपर/g, " sleeper "],
  [/दिव्यांगजन|दिव्यांग|विकलांग/g, " divyang "],
  [/तत्काल/g, " tatkal "],
  [/सामान्य/g, " general "],
  [/नहीं/g, " nahi "],
  [/हाँ|हां/g, " haan "],
  [/से/g, " se "],
  [/तक/g, " tak "],
  [/आज/g, " aaj "],
  [/कल/g, " kal "],
  [/परसों/g, " parso "],
  [/दोबारा/g, " dobara "],
  [/वापस/g, " wapas "],
  [/शुरू/g, " shuru "],
  [/मदद/g, " madad "],
  [/धीरे/g, " dheere "],
  [/बोलो/g, " bolo "],
  [/सक्षम/g, " saksham "]
];

const DEVANAGARI_DIGITS: Record<string, string> = {
  "०": "0",
  "१": "1",
  "२": "2",
  "३": "3",
  "४": "4",
  "५": "5",
  "६": "6",
  "७": "7",
  "८": "8",
  "९": "9"
};

const WORD_NUMBERS: Record<string, number> = {
  ek: 1,
  एक: 1,
  first: 1,
  "1st": 1,
  one: 1,
  do: 2,
  दो: 2,
  second: 2,
  "2nd": 2,
  two: 2,
  teen: 3,
  तीन: 3,
  third: 3,
  "3rd": 3,
  three: 3,
  chaar: 4,
  char: 4,
  चार: 4,
  fourth: 4,
  "4th": 4,
  four: 4,
  paanch: 5,
  panch: 5,
  पांच: 5,
  पाँच: 5,
  fifth: 5,
  "5th": 5,
  five: 5,
  chhah: 6,
  chhe: 6,
  che: 6,
  छह: 6,
  sixth: 6,
  "6th": 6,
  six: 6,
  saat: 7,
  sat: 7,
  सात: 7,
  seventh: 7,
  "7th": 7,
  seven: 7,
  aath: 8,
  ath: 8,
  आठ: 8,
  eighth: 8,
  "8th": 8,
  eight: 8,
  nau: 9,
  नौ: 9,
  ninth: 9,
  "9th": 9,
  nine: 9,
  das: 10,
  दस: 10,
  tenth: 10,
  "10th": 10,
  ten: 10,
  gyaarah: 11,
  gyarah: 11,
  ग्यारह: 11,
  eleventh: 11,
  "11th": 11,
  eleven: 11,
  baarah: 12,
  barah: 12,
  बारह: 12,
  twelfth: 12,
  "12th": 12,
  twelve: 12,
  terah: 13,
  तेरह: 13,
  "13th": 13,
  thirteen: 13,
  chaudah: 14,
  चौदह: 14,
  "14th": 14,
  fourteen: 14,
  pandrah: 15,
  पंद्रह: 15,
  "15th": 15,
  fifteen: 15,
  solah: 16,
  सोलह: 16,
  "16th": 16,
  sixteen: 16,
  satrah: 17,
  सत्रह: 17,
  "17th": 17,
  seventeen: 17,
  atharah: 18,
  अठारह: 18,
  "18th": 18,
  eighteen: 18,
  unnees: 19,
  unnis: 19,
  उन्नीस: 19,
  "19th": 19,
  nineteen: 19,
  bees: 20,
  bis: 20,
  बीस: 20,
  "20th": 20,
  twenty: 20,
  ikkees: 21,
  ikkis: 21,
  इक्कीस: 21,
  "21st": 21,
  baaees: 22,
  baees: 22,
  bais: 22,
  बाईस: 22,
  "22nd": 22,
  teyees: 23,
  teesra: 3,
  teis: 23,
  तेईस: 23,
  "23rd": 23,
  chaubees: 24,
  chaubis: 24,
  चोबीस: 24,
  चौबीस: 24,
  "24th": 24,
  pachees: 25,
  pachis: 25,
  pacchees: 25,
  पच्चीस: 25,
  "25th": 25,
  chhabbees: 26,
  chhabbis: 26,
  छब्बीस: 26,
  "26th": 26,
  sattaees: 27,
  sattais: 27,
  सत्ताईस: 27,
  "27th": 27,
  athaees: 28,
  attaees: 28,
  athais: 28,
  अट्ठाईस: 28,
  "28th": 28,
  untees: 29,
  untis: 29,
  उनतीस: 29,
  "29th": 29,
  tees: 30,
  tis: 30,
  तीस: 30,
  "30th": 30,
  thirty: 30,
  iktees: 31,
  iktis: 31,
  इकतीस: 31,
  "31st": 31
};

const MONTHS: Record<string, number> = {
  jan: 1,
  january: 1,
  janvari: 1,
  feb: 2,
  february: 2,
  farvari: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  aprail: 4,
  may: 5,
  mai: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  agast: 8,
  sep: 9,
  sept: 9,
  september: 9,
  sitambar: 9,
  oct: 10,
  october: 10,
  aktubar: 10,
  nov: 11,
  november: 11,
  navambar: 11,
  novambar: 11,
  dec: 12,
  december: 12,
  disambar: 12,
  decambar: 12
};

export function normalizeText(raw: string): string {
  let out = raw.trim();

  out = out.replace(/[०-९]/g, (ch) => DEVANAGARI_DIGITS[ch] ?? ch);
  for (const [pattern, replacement] of DEVANAGARI_REPLACEMENTS) {
    out = out.replace(pattern, replacement);
  }

  out = out
    .toLowerCase()
    .replace(/['’`]/g, "")
    .replace(/\ba\.?\s*c\.?\b/g, " ac ")
    .replace(/[-–—]/g, " ")
    .replace(/[,;|!?]/g, " , ")
    .replace(/\.(?=\s|$)/g, " ")
    .replace(/\b(railway\s+station|junction\s+station|station)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  // Normalize Hindi/English number words outside already-numeric tokens
  const tokens = out.split(" ").map((tok) => {
    if (/^\d+(st|nd|rd|th)$/.test(tok)) {
      return tok.replace(/(st|nd|rd|th)$/, "");
    }
    return tok;
  });

  return tokens.join(" ").replace(/\s+/g, " ").trim();
}

const COMPOUND_TENS: Record<string, number> = {
  twenty: 20,
  thirty: 30
};

const COMPOUND_UNITS: Record<string, number> = {
  one: 1,
  first: 1,
  two: 2,
  second: 2,
  three: 3,
  third: 3,
  four: 4,
  fourth: 4,
  five: 5,
  fifth: 5,
  six: 6,
  sixth: 6,
  seven: 7,
  seventh: 7,
  eight: 8,
  eighth: 8,
  nine: 9,
  ninth: 9
};

export function normalizeWordNumbers(text: string): string {
  const rawTokens = text.split(" ");
  const out: string[] = [];

  for (let i = 0; i < rawTokens.length; i++) {
    const tok = rawTokens[i];
    const next = rawTokens[i + 1];
    if (tok in COMPOUND_TENS && next && next in COMPOUND_UNITS) {
      out.push(String(COMPOUND_TENS[tok] + COMPOUND_UNITS[next]));
      i += 1;
      continue;
    }
    out.push(tok in WORD_NUMBERS ? String(WORD_NUMBERS[tok]) : tok);
  }

  return out.join(" ");
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function formatDateIso(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function parseDateFromClause(
  normalizedClause: string,
  referenceDate: Date = new Date()
): string | null {
  const numText = normalizeWordNumbers(normalizedClause);

  // Explicit ISO date YYYY-MM-DD
  const isoMatch = numText.match(/\b(20\d{2})-(\d{1,2})-(\d{1,2})\b/);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    return `${y}-${pad2(Number(m))}-${pad2(Number(d))}`;
  }

  // Relative dates
  if (/\b(day after tomorrow|parso|parson)\b/.test(numText)) {
    const d = new Date(referenceDate);
    d.setDate(d.getDate() + 2);
    return formatDateIso(d);
  }
  if (/\b(tomorrow|kal)\b/.test(numText)) {
    const d = new Date(referenceDate);
    d.setDate(d.getDate() + 1);
    return formatDateIso(d);
  }
  if (/\b(today|aaj)\b/.test(numText)) {
    return formatDateIso(referenceDate);
  }

  // Month + Day or Day + Month
  const monthNames = Object.keys(MONTHS).join("|");
  const dayMonthRegex = new RegExp(`\\b(\\d{1,2})\\s*(?:of\\s+)?(${monthNames})\\b`);
  const monthDayRegex = new RegExp(`\\b(${monthNames})\\s+(\\d{1,2})\\b`);

  let day: number | null = null;
  let month: number | null = null;

  const dm = numText.match(dayMonthRegex);
  if (dm) {
    day = Number(dm[1]);
    month = MONTHS[dm[2]];
  } else {
    const md = numText.match(monthDayRegex);
    if (md) {
      month = MONTHS[md[1]];
      day = Number(md[2]);
    }
  }

  if (day && month && day >= 1 && day <= 31) {
    const refMonth = referenceDate.getMonth() + 1;
    let year = referenceDate.getFullYear();
    // If requested month is far earlier in the year (e.g. asking for Jan when in Nov), assume next year
    if (month < refMonth - 2) {
      year += 1;
    }
    return `${year}-${pad2(month)}-${pad2(day)}`;
  }

  // DD/MM or DD-MM
  const slashMatch = numText.match(/\b(\d{1,2})[/-](\d{1,2})\b/);
  if (slashMatch) {
    const d = Number(slashMatch[1]);
    const m = Number(slashMatch[2]);
    if (d >= 1 && d <= 31 && m >= 1 && m <= 12) {
      return `${referenceDate.getFullYear()}-${pad2(m)}-${pad2(d)}`;
    }
  }

  return null;
}

export function extractClassFromClause(normalizedClause: string): TravelClass | null {
  // Replace common STT mishearing "tree ac" -> "3 ac" before number normalization
  const prepped = normalizedClause.replace(/\btree\s+ac\b/g, "3 ac");
  const numText = normalizeWordNumbers(prepped);

  if (
    /\b(3e|3\s*e|3\s*ac\s*economy|3\s*tier\s*economy|economy\s*ac|ac\s*economy|ac\s*3\s*economy)\b/.test(
      numText
    )
  ) {
    return "3E";
  }
  if (
    /\b(3a|3\s*a|3\s*ac|ac\s*3|3\s*tier\s*ac|ac\s*3\s*tier|ac\s*tier\s*3|tier\s*3|3\s*tier)\b/.test(
      numText
    )
  ) {
    return "3A";
  }
  if (
    /\b(2a|2\s*a|2\s*ac|ac\s*2|2\s*tier\s*ac|ac\s*2\s*tier|ac\s*tier\s*2|tier\s*2|2\s*tier)\b/.test(
      numText
    )
  ) {
    return "2A";
  }
  if (
    /\b(1a|1\s*a|1\s*ac|ac\s*1|1\s*tier\s*ac|ac\s*1\s*tier|ac\s*tier\s*1|tier\s*1|1\s*tier|1\s*class\s*ac|ac\s*1\s*class)\b/.test(
      numText
    )
  ) {
    return "1A";
  }
  if (/\b(sleeper\s*class|sleeper\s*coach|sleeper|sl\s*class|sl|slipar)\b/.test(numText)) {
    return "SL";
  }
  if (
    /\b(executive\s*chair\s*car|executive\s*chair|executive\s*class|executive|ec)\b/.test(
      numText
    )
  ) {
    return "EC";
  }
  if (/\b(ac\s*chair\s*car|chair\s*car|chaircar|ac\s*chair|cc)\b/.test(numText)) {
    return "CC";
  }
  if (
    /\b(2s|2\s*s|2\s*sitting|2\s*seating|general\s*sitting|general\s*seating|sitting)\b/.test(
      numText
    )
  ) {
    return "2S";
  }

  return null;
}

export function extractQuotaFromClause(
  normalizedClause: string
): { quota: QuotaCode | null; explicitConcession?: boolean } {
  if (/\b(tatkal|tatkaal|tq|urgent)\b/.test(normalizedClause)) {
    return { quota: "TQ" };
  }
  if (
    /\b(disability|disabled|differently\s*abled|handicap|handicapped|physically\s*handicapped|physically\s*challenged|person\s*with\s*disability|divyang\s*jan|divyang|divyangjan|viklang|concession|concessional|hp|pwd)\b/.test(
      normalizedClause
    )
  ) {
    return { quota: "HP", explicitConcession: true };
  }
  if (/\b(general|gn|samanya|normal)\b/.test(normalizedClause)) {
    return { quota: "GN" };
  }
  return { quota: null };
}
