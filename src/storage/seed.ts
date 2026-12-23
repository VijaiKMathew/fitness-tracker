import {
  computeCompositeScore,
  type BodyEntry,
  type PhotoContext,
  type PhotoEntry,
  type Profile,
  type ZoneId,
} from "../core/metrics";
import syntheticSeed from "./syntheticSeed.json";

export interface LocalUser {
  id: string;
  name: string;
  subtitle: string;
  pin?: string;
}

export interface SeedPayload {
  user: LocalUser;
  profile: Profile;
  bodyEntries: BodyEntry[];
  photoEntries: Array<Omit<PhotoEntry, "imageDataUrl"> & { imageDataUrl: string }>;
}

function makePlaceholderSvg(
  label: string,
  date: string,
  score: number,
  bg: string,
  accent: string
): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500" viewBox="0 0 400 500">
    <rect width="400" height="500" fill="${bg}"/>
    <circle cx="200" cy="190" r="88" fill="${accent}" fill-opacity="0.16"/>
    <rect x="128" y="290" width="144" height="12" rx="6" fill="${accent}" fill-opacity="0.28"/>
    <rect x="148" y="316" width="104" height="10" rx="5" fill="${accent}" fill-opacity="0.18"/>
    <text x="200" y="185" text-anchor="middle" font-family="system-ui,sans-serif" font-size="26" font-weight="700" fill="${accent}">${score}/100</text>
    <text x="200" y="216" text-anchor="middle" font-family="system-ui,sans-serif" font-size="14" fill="#374151">${label}</text>
    <text x="200" y="455" text-anchor="middle" font-family="system-ui,sans-serif" font-size="14" fill="#6b7280">Synthetic Check-in · ${date}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function makePhoto(
  id: string,
  date: string,
  zone: ZoneId,
  context: PhotoContext,
  scores: Record<string, number>,
  label: string,
  bg: string,
  accent: string,
  notes: string
) {
  const compositeScore = computeCompositeScore(zone, scores);
  return {
    id,
    date,
    zone,
    context,
    scores,
    compositeScore,
    notes,
    imageDataUrl: makePlaceholderSvg(label, date, compositeScore ?? 0, bg, accent),
  };
}

export const SEED_USERS: SeedPayload[] = [
  {
    user: {
      id: "arjun",
      name: "Arjun (Demo — Male, 32)",
      subtitle: "166 cm · 100.0 → 73.0 kg · 10-mo synthetic cut",
    },
    profile: {
      heightCm: 166,
      sex: "male",
      age: 32,
      population: "south_asian",
      targetWeightKg: 68,
    },
    bodyEntries: syntheticSeed.arjun.bodyEntries as BodyEntry[],
    photoEntries: syntheticSeed.arjun.photoEntries as unknown as SeedPayload["photoEntries"],
  },
  {
    user: {
      id: "priya",
      name: "Priya (Demo — Female, 28)",
      subtitle: "158 cm · 64.0 kg → 60.2 kg · Recomposition",
    },
    profile: {
      heightCm: 158,
      sex: "female",
      age: 28,
      population: "south_asian",
      targetWeightKg: 55,
    },
    bodyEntries: [
      { id: "p1", date: "2026-11-05", weightKg: 64.0, waistCm: 82, neckCm: 32, hipCm: 98, chestCm: 88, bicepLeftCm: 26.5, bicepRightCm: 26.5, notes: "Starting log" },
      { id: "p2", date: "2026-11-26", weightKg: 62.1, waistCm: 79.5, neckCm: 31.8, hipCm: 96.5, chestCm: 87, bicepLeftCm: 26.7, bicepRightCm: 26.8, notes: "Strength 3x/wk" },
      { id: "p3", date: "2026-12-20", weightKg: 60.2, waistCm: 77, neckCm: 31.5, hipCm: 95, chestCm: 86, bicepLeftCm: 27.0, bicepRightCm: 27.1, notes: "Below 80 cm cutoff" },
    ],
    photoEntries: [
      makePhoto("pp1", "2026-11-05", "full_body", "morning_fasted", { leanness: 5, taper: 5.5, muscularity: 5, posture: 6 }, "Full Body · Start", "#f3efe8", "#9a3412", "Baseline"),
      makePhoto("pp2", "2026-12-20", "full_body", "morning_fasted", { leanness: 6.5, taper: 7, muscularity: 6.5, posture: 7.5 }, "Full Body · Now", "#e6f0ec", "#1f5f4a", "Waist -5 cm"),
      makePhoto("pp3", "2026-11-05", "face", "morning_fasted", { chubbiness: 5.5, jawline: 5.5, puffiness: 5, energy: 6, refreshed: 6 }, "Face · Start", "#f3efe8", "#9a3412", "Baseline — steady active look"),
      makePhoto("pp4", "2026-12-20", "face", "morning_fasted", { chubbiness: 4, jawline: 7, puffiness: 3.5, energy: 8.5, refreshed: 7.5 }, "Face · Now", "#e6f0ec", "#1f5f4a", "Sharper jawline, energetic look"),
    ],
  },
  {
    user: {
      id: "karthik",
      name: "Karthik (Demo — Male, 26)",
      subtitle: "174 cm · 66.0 → 84.0 kg · 10-mo synthetic bulk",
    },
    profile: {
      heightCm: 174,
      sex: "male",
      age: 26,
      population: "south_asian",
      targetWeightKg: 84,
    },
    bodyEntries: syntheticSeed.karthik.bodyEntries as BodyEntry[],
    photoEntries: syntheticSeed.karthik.photoEntries as unknown as SeedPayload["photoEntries"],
  },
];
