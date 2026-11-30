import type { StationRecord, TrainRecord, TrainStop } from "./types";

export const SEEDED_STATIONS: StationRecord[] = [
  {
    code: "GKP",
    officialName: "Gorakhpur Jn",
    cityGroup: "GORAKHPUR",
    aliases: [
      "gorakhpur",
      "gorakhpur jn",
      "gkp",
      "gorakpur",
      "gorakhpur junction",
      "गोरखपुर"
    ]
  },
  {
    code: "CNB",
    officialName: "Kanpur Central",
    cityGroup: "KANPUR",
    aliases: [
      "kanpur",
      "kanpur central",
      "cnb",
      "kanpur jn",
      "kaanpur",
      "कानपुर"
    ]
  },
  {
    code: "LKO",
    officialName: "Lucknow NR",
    cityGroup: "LUCKNOW",
    aliases: [
      "lucknow",
      "lko",
      "charbagh",
      "lucknow charbagh",
      "lakhnau",
      "लखनऊ"
    ]
  },
  {
    code: "LJN",
    officialName: "Lucknow Jn",
    cityGroup: "LUCKNOW",
    aliases: ["lucknow jn", "ljn", "lucknow junction"]
  },
  {
    code: "ASH",
    officialName: "Aishbagh",
    cityGroup: "LUCKNOW",
    aliases: ["aishbagh", "ash", "aishbagh lucknow"]
  },
  {
    code: "GTNR",
    officialName: "Gomti Nagar",
    cityGroup: "LUCKNOW",
    aliases: ["gomti nagar", "gtnr", "gomtinagar"]
  },
  {
    code: "NDLS",
    officialName: "New Delhi",
    cityGroup: "DELHI",
    aliases: [
      "new delhi",
      "delhi",
      "ndls",
      "dilli",
      "nayi dilli",
      "नई दिल्ली",
      "दिल्ली"
    ]
  },
  {
    code: "ANVT",
    officialName: "Anand Vihar Terminal",
    cityGroup: "DELHI",
    aliases: ["anand vihar", "anvt", "anand vihar delhi", "आनंद विहार"]
  },
  {
    code: "LTT",
    officialName: "Lokmanya Tilak Terminus",
    cityGroup: "MUMBAI",
    aliases: [
      "ltt",
      "kurla",
      "lokmanya tilak",
      "mumbai",
      "bombay",
      "bambai",
      "मुंबई"
    ]
  },
  {
    code: "CSMT",
    officialName: "Chhatrapati Shivaji Maharaj Terminus",
    cityGroup: "MUMBAI",
    aliases: ["csmt", "cst", "mumbai cst", "vt", "mumbai csmt"]
  },
  {
    code: "MMCT",
    officialName: "Mumbai Central",
    cityGroup: "MUMBAI",
    aliases: ["mmct", "mumbai central", "bct"]
  },
  {
    code: "BSB",
    officialName: "Varanasi Jn",
    cityGroup: "VARANASI",
    aliases: ["varanasi", "banaras", "kashi", "bsb", "वाराणसी", "बनारस"]
  },
  {
    code: "PRYJ",
    officialName: "Prayagraj Jn",
    cityGroup: "PRAYAGRAJ",
    aliases: ["prayagraj", "allahabad", "pryj", "प्रयागराज"]
  }
];

export const SEEDED_TRAINS: TrainRecord[] = [
  {
    trainNo: "15004",
    trainName: "Chauri Chaura Express",
    aliases: ["chauri chaura", "chori chora", "chauri", "15004", "चौरी चौरा"],
    stops: [
      { stationCode: "GKP", arrival: null, departure: "23:15", dayOffset: 0 },
      { stationCode: "BSB", arrival: "04:10", departure: "04:20", dayOffset: 1 },
      { stationCode: "PRYJ", arrival: "07:35", departure: "07:45", dayOffset: 1 },
      { stationCode: "CNB", arrival: "11:30", departure: null, dayOffset: 1 }
    ],
    classes: ["1A", "2A", "3A", "SL"],
    baseFares: { "1A": 2120, "2A": 1260, "3A": 880, SL: 330 },
    divyangjanEligible: true,
    durationSummary: "12h 15m"
  },
  {
    trainNo: "12555",
    trainName: "Gorakhdham SF Express",
    aliases: ["gorakhdham", "gorakdham", "12555", "गोरखधाम"],
    stops: [
      { stationCode: "GKP", arrival: null, departure: "16:20", dayOffset: 0 },
      { stationCode: "LKO", arrival: "21:10", departure: "21:20", dayOffset: 0 },
      { stationCode: "CNB", arrival: "23:10", departure: "23:15", dayOffset: 0 },
      { stationCode: "NDLS", arrival: "05:15", departure: null, dayOffset: 1 }
    ],
    classes: ["1A", "2A", "3A", "SL"],
    baseFares: { "1A": 2580, "2A": 1540, "3A": 1080, SL: 410 },
    divyangjanEligible: true,
    durationSummary: "12h 55m"
  },
  {
    trainNo: "15565",
    trainName: "Vaishali SF Express",
    aliases: ["vaishali", "baishali", "vaisali", "15565", "वैशाली"],
    stops: [
      { stationCode: "GKP", arrival: null, departure: "17:00", dayOffset: 0 },
      { stationCode: "LKO", arrival: "21:50", departure: "22:00", dayOffset: 0 },
      { stationCode: "CNB", arrival: "23:50", departure: "23:55", dayOffset: 0 },
      { stationCode: "NDLS", arrival: "06:45", departure: null, dayOffset: 1 }
    ],
    classes: ["1A", "2A", "3A", "3E", "SL"],
    baseFares: { "1A": 2580, "2A": 1540, "3A": 1080, "3E": 990, SL: 410 },
    divyangjanEligible: true,
    durationSummary: "13h 45m"
  },
  {
    trainNo: "12557",
    trainName: "Sapt Kranti SF Express",
    aliases: ["sapt kranti", "saptkranti", "sat kranti", "12557"],
    stops: [
      { stationCode: "GKP", arrival: null, departure: "18:40", dayOffset: 0 },
      { stationCode: "LKO", arrival: "23:25", departure: "23:35", dayOffset: 0 },
      { stationCode: "ANVT", arrival: "07:45", departure: null, dayOffset: 1 }
    ],
    classes: ["1A", "2A", "3A", "3E", "SL"],
    baseFares: { "1A": 2510, "2A": 1490, "3A": 1050, "3E": 960, SL: 395 },
    divyangjanEligible: true,
    durationSummary: "13h 05m"
  },
  {
    trainNo: "22537",
    trainName: "Kushinagar SF Express",
    aliases: ["kushinagar", "kusinagar", "22537", "कुशीनगर"],
    stops: [
      { stationCode: "GKP", arrival: null, departure: "17:35", dayOffset: 0 },
      { stationCode: "ASH", arrival: "22:35", departure: "22:45", dayOffset: 0 },
      { stationCode: "CNB", arrival: "00:30", departure: "00:35", dayOffset: 1 },
      { stationCode: "LTT", arrival: "00:20", departure: null, dayOffset: 2 }
    ],
    classes: ["1A", "2A", "3A", "SL"],
    baseFares: { "1A": 4120, "2A": 2440, "3A": 1690, SL: 640 },
    divyangjanEligible: true,
    durationSummary: "30h 45m"
  },
  {
    trainNo: "12541",
    trainName: "GKP LTT SF Express",
    aliases: ["ltt express", "gorakhpur mumbai", "12541", "gkp ltt"],
    stops: [
      { stationCode: "GKP", arrival: null, departure: "21:50", dayOffset: 0 },
      { stationCode: "ASH", arrival: "02:50", departure: "03:00", dayOffset: 1 },
      { stationCode: "CNB", arrival: "04:45", departure: "04:50", dayOffset: 1 },
      { stationCode: "LTT", arrival: "04:00", departure: null, dayOffset: 2 }
    ],
    classes: ["1A", "2A", "3A", "SL"],
    baseFares: { "1A": 4120, "2A": 2440, "3A": 1690, SL: 640 },
    divyangjanEligible: true,
    durationSummary: "30h 10m"
  },
  {
    trainNo: "15031",
    trainName: "GKP Lucknow Intercity",
    aliases: ["intercity", "lucknow intercity", "15031"],
    stops: [
      { stationCode: "GKP", arrival: null, departure: "05:45", dayOffset: 0 },
      { stationCode: "LJN", arrival: "11:25", departure: null, dayOffset: 0 }
    ],
    classes: ["CC", "2S", "SL"],
    baseFares: { CC: 440, "2S": 125, SL: 210 },
    divyangjanEligible: true,
    durationSummary: "5h 40m"
  },
  {
    trainNo: "22549",
    trainName: "Gorakhpur Vande Bharat",
    aliases: ["vande bharat", "bande bharat", "22549", "वंदे भारत"],
    stops: [
      { stationCode: "GKP", arrival: null, departure: "06:05", dayOffset: 0 },
      { stationCode: "LKO", arrival: "10:15", departure: "10:20", dayOffset: 0 },
      { stationCode: "PRYJ", arrival: "13:35", departure: null, dayOffset: 0 }
    ],
    classes: ["CC", "EC"],
    baseFares: { CC: 920, EC: 1760 },
    divyangjanEligible: false,
    durationSummary: "7h 30m"
  },
  {
    trainNo: "12533",
    trainName: "Pushpak SF Express",
    aliases: ["pushpak", "puspak", "12533", "पुष्पक"],
    stops: [
      { stationCode: "LJN", arrival: null, departure: "21:25", dayOffset: 0 },
      { stationCode: "CNB", arrival: "23:00", departure: "23:05", dayOffset: 0 },
      { stationCode: "CSMT", arrival: "22:45", departure: null, dayOffset: 1 }
    ],
    classes: ["1A", "2A", "3A", "3E", "SL"],
    baseFares: { "1A": 3850, "2A": 2280, "3A": 1580, "3E": 1440, SL: 595 },
    divyangjanEligible: true,
    durationSummary: "25h 20m"
  },
  {
    trainNo: "12419",
    trainName: "Gomti Express",
    aliases: ["gomti", "gomati", "12419", "गोमती"],
    stops: [
      { stationCode: "LKO", arrival: null, departure: "05:45", dayOffset: 0 },
      { stationCode: "CNB", arrival: "07:10", departure: "07:15", dayOffset: 0 },
      { stationCode: "NDLS", arrival: "15:00", departure: null, dayOffset: 0 }
    ],
    classes: ["1A", "2A", "CC", "2S"],
    baseFares: { "1A": 1840, "2A": 1090, CC: 660, "2S": 185 },
    divyangjanEligible: true,
    durationSummary: "9h 15m"
  },
  {
    trainNo: "12952",
    trainName: "Mumbai Tejas Rajdhani",
    aliases: ["rajdhani", "mumbai rajdhani", "tejas rajdhani", "12952"],
    stops: [
      { stationCode: "NDLS", arrival: null, departure: "16:55", dayOffset: 0 },
      { stationCode: "MMCT", arrival: "08:35", departure: null, dayOffset: 1 }
    ],
    classes: ["1A", "2A", "3A"],
    baseFares: { "1A": 4890, "2A": 2950, "3A": 2150 },
    divyangjanEligible: true,
    durationSummary: "15h 40m"
  }
];

export const STATION_BY_CODE: Record<string, StationRecord> = Object.fromEntries(
  SEEDED_STATIONS.map((s) => [s.code, s])
);

export const TRAIN_BY_NO: Record<string, TrainRecord> = Object.fromEntries(
  SEEDED_TRAINS.map((t) => [t.trainNo, t])
);

export function getStationCityGroup(code: string | null): string | null {
  if (!code) return null;
  return STATION_BY_CODE[code]?.cityGroup ?? null;
}

export interface MatchedTrainSegment {
  train: TrainRecord;
  fromStop: TrainStop;
  toStop: TrainStop;
  fromIndex: number;
  toIndex: number;
  segmentFraction: number;
}

/**
 * Matches trains serving the requested origin before destination.
 * Matches either exact station code or shared cityGroup (e.g. LKO <-> LJN/ASH, NDLS <-> ANVT, LTT <-> CSMT/MMCT).
 */
export function findMatchingTrainSegments(
  fromCode: string | null,
  toCode: string | null,
  preferredTrainNo?: string | null
): MatchedTrainSegment[] {
  if (!fromCode || !toCode) return [];

  const fromGroup = getStationCityGroup(fromCode);
  const toGroup = getStationCityGroup(toCode);

  const matchesStop = (stopCode: string, targetCode: string, targetGroup: string | null) => {
    if (stopCode === targetCode) return true;
    const stopGroup = getStationCityGroup(stopCode);
    return Boolean(targetGroup && stopGroup && stopGroup === targetGroup);
  };

  const results: MatchedTrainSegment[] = [];

  for (const train of SEEDED_TRAINS) {
    // Prefer exact station match first, then cityGroup match
    let fromIdx = train.stops.findIndex((s) => s.stationCode === fromCode);
    if (fromIdx === -1) {
      fromIdx = train.stops.findIndex((s) => matchesStop(s.stationCode, fromCode, fromGroup));
    }

    let toIdx = train.stops.findIndex((s, idx) => idx > fromIdx && s.stationCode === toCode);
    if (toIdx === -1 && fromIdx !== -1) {
      toIdx = train.stops.findIndex(
        (s, idx) => idx > fromIdx && matchesStop(s.stationCode, toCode, toGroup)
      );
    }

    if (fromIdx !== -1 && toIdx !== -1 && fromIdx < toIdx) {
      const totalHops = Math.max(1, train.stops.length - 1);
      const segmentHops = toIdx - fromIdx;
      results.push({
        train,
        fromStop: train.stops[fromIdx],
        toStop: train.stops[toIdx],
        fromIndex: fromIdx,
        toIndex: toIdx,
        segmentFraction: segmentHops / totalHops
      });
    }
  }

  if (preferredTrainNo) {
    results.sort((a, b) => {
      if (a.train.trainNo === preferredTrainNo) return -1;
      if (b.train.trainNo === preferredTrainNo) return 1;
      return 0;
    });
  }

  return results;
}
