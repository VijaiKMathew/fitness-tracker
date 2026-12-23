export type ZoneId = "abs" | "biceps" | "full_body" | "face";
export type PhotoContext = "morning_fasted" | "post_workout_pump" | "other";
export type AlbumType = "official" | "motivation_pump";
export type CameraType = "rear_distance" | "front_close" | "imported";
export type Sex = "male" | "female";

export type Population = "south_asian" | "global";

export interface Profile {
  heightCm: number;
  sex: Sex;
  age?: number;
  population?: Population;
  targetWeightKg?: number;
}

export interface BodyEntry {
  id: string;
  date: string; // YYYY-MM-DD
  weightKg: number;
  waistCm?: number;
  neckCm?: number;
  hipCm?: number;
  chestCm?: number;
  bicepLeftCm?: number;
  bicepRightCm?: number;
  notes?: string;
}

export interface ZoneField {
  key: string;
  label: string;
  weight: number;
  invert?: boolean; // lower raw score = better
  hint: string;
}

export interface PhotoEntry {
  id: string;
  date: string; // YYYY-MM-DD
  zone: ZoneId;
  context: PhotoContext;
  albumType?: AlbumType;
  cameraType?: CameraType;
  scores: Record<string, number>; // 0..10 per sub-metric
  compositeScore: number | null; // 0..100, null until every sub-metric is rated
  notes?: string;
  imageDataUrl?: string; // stored in IndexedDB, omitted in lightweight metadata lists
}

export interface Milestone {
  index: number;
  targetKg: number;
  reached: boolean;
}

export const ZONE_META: Record<
  ZoneId,
  { label: string; subtitle: string; fields: ZoneField[] }
> = {
  abs: {
    label: "Abs",
    subtitle: "Midsection & visceral-fat proxy",
    fields: [
      { key: "leanness", label: "Subcutaneous Leanness", weight: 0.3, hint: "0 = heavy layer, 10 = very lean" },
      { key: "bloating", label: "Bloating / Distension", weight: 0.2, invert: true, hint: "0 = flat waist, 10 = bloated" },
      { key: "definition", label: "Six-Pack Definition", weight: 0.3, hint: "0 = none, 5 = upper 4, 10 = crisp 6" },
      { key: "tightness", label: "Lower-Ab Tightness", weight: 0.2, hint: "0 = soft sides, 10 = tight V-line" },
    ],
  },
  biceps: {
    label: "Biceps",
    subtitle: "Peak, vascularity & separation",
    fields: [
      { key: "size", label: "Apparent Peak / Size", weight: 0.35, hint: "Pair with L/R tape cm" },
      { key: "vascularity", label: "Vascularity / Veins", weight: 0.25, hint: "0 = none, 10 = pronounced" },
      { key: "separation", label: "Muscle Separation", weight: 0.4, hint: "0 = smooth, 10 = sharp tie-in" },
    ],
  },
  full_body: {
    label: "Full Body",
    subtitle: "Overall composition & symmetry",
    fields: [
      { key: "leanness", label: "Overall Leanness", weight: 0.35, hint: "Visual complement to BF%" },
      { key: "taper", label: "V-Taper / Proportions", weight: 0.25, hint: "Shoulder-to-waist ratio" },
      { key: "muscularity", label: "Muscularity / Tone", weight: 0.25, hint: "Overall density & presence" },
      { key: "posture", label: "Posture & Symmetry", weight: 0.15, hint: "Level shoulders, neutral spine" },
    ],
  },
  face: {
    label: "Face",
    subtitle: "Chubbiness, jawline & energy",
    fields: [
      { key: "chubbiness", label: "Facial Chubbiness", weight: 0.25, invert: true, hint: "0 = lean cheeks, 10 = full" },
      { key: "jawline", label: "Jawline Definition", weight: 0.3, hint: "0 = soft, 10 = crisp" },
      { key: "puffiness", label: "Puffiness / Water", weight: 0.15, invert: true, hint: "0 = fresh, 10 = puffy" },
      { key: "energy", label: "Energy / Alertness", weight: 0.2, hint: "0–3 = drowsy, 4–6.5 = active, 7–10 = energetic" },
      { key: "refreshed", label: "Overall Refreshed Look", weight: 0.1, hint: "Rested, lean appearance" },
    ],
  },
};

export const CONTEXT_LABELS: Record<PhotoContext, string> = {
  morning_fasted: "Morning Fasted",
  post_workout_pump: "Post-Workout Pump",
  other: "Other Lighting/Time",
};

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

/** Returns null unless every sub-metric of the zone has been rated. */
export function computeCompositeScore(
  zone: ZoneId,
  scores: Record<string, number>
): number | null {
  let total = 0;
  for (const f of ZONE_META[zone].fields) {
    const value = scores[f.key];
    if (value === undefined || !Number.isFinite(value)) return null;
    const raw = clamp(value, 0, 10);
    total += (f.invert ? 10 - raw : raw) * f.weight;
  }
  return Math.round(total * 10 * 10) / 10; // 0..100 rounded to 1 decimal
}

export function computeBMI(weightKg: number, heightCm: number): number | null {
  if (weightKg <= 0 || heightCm <= 0) return null;
  const m = heightCm / 100;
  return Math.round((weightKg / (m * m)) * 10) / 10;
}

export function computeWHtR(waistCm?: number, heightCm?: number): number | null {
  if (!waistCm || !heightCm || waistCm <= 0 || heightCm <= 0) return null;
  return Math.round((waistCm / heightCm) * 1000) / 1000;
}

export function computeNavyBodyFat(params: {
  sex: Sex;
  heightCm: number;
  waistCm?: number;
  neckCm?: number;
  hipCm?: number;
}): number | null {
  const { sex, heightCm, waistCm, neckCm, hipCm } = params;
  if (!heightCm || !waistCm || !neckCm) return null;
  if (sex === "male") {
    const diff = waistCm - neckCm;
    if (diff <= 0) return null;
    const bf =
      495 /
        (1.0324 - 0.19077 * Math.log10(diff) + 0.15456 * Math.log10(heightCm)) -
      450;
    return Math.round(clamp(bf, 2, 65) * 10) / 10;
  }
  if (!hipCm) return null;
  const sum = waistCm + hipCm - neckCm;
  if (sum <= 0) return null;
  const bf =
    495 /
      (1.29579 - 0.35004 * Math.log10(sum) + 0.221 * Math.log10(heightCm)) -
    450;
  return Math.round(clamp(bf, 5, 70) * 10) / 10;
}

export function computeEMA(
  entries: Array<{ date: string; weightKg: number }>,
  period = 7
): Array<{ date: string; weightKg: number; ema: number }> {
  const sorted = [...entries].sort((a, b) => a.date.localeCompare(b.date));
  if (sorted.length === 0) return [];
  const k = 2 / (period + 1);
  let ema = sorted[0].weightKg;
  return sorted.map((e, i) => {
    if (i > 0) {
      // Time-aware smoothing: a longer gap gives the new weight more influence.
      const gapMs = Date.parse(e.date) - Date.parse(sorted[i - 1].date);
      const days = Math.max(1, Math.round(gapMs / 86_400_000) || 1);
      const alpha = 1 - (1 - k) ** days;
      ema = e.weightKg * alpha + ema * (1 - alpha);
    }
    return {
      date: e.date,
      weightKg: e.weightKg,
      ema: Math.round(ema * 100) / 100,
    };
  });
}

export function getWhTRStatus(whtr: number | null): string {
  if (whtr === null) return "Add waist cm";
  if (whtr < 0.43) return "Very lean";
  if (whtr < 0.5) return "Healthy target";
  if (whtr < 0.58) return "Elevated proxy";
  return "High risk proxy";
}

export function getBMIStatus(
  bmi: number | null,
  population: Population = "south_asian"
): string {
  if (bmi === null) return "—";
  if (population === "south_asian") {
    if (bmi < 18.5) return "Underweight (Asian)";
    if (bmi < 23) return "Normal (Asian)";
    if (bmi < 25) return "Overweight (Asian)";
    if (bmi < 30) return "Obese I (Asian)";
    return "Obese II (Asian)";
  }
  if (bmi < 18.5) return "Underweight";
  if (bmi < 25) return "Normal";
  if (bmi < 30) return "Overweight";
  return "Obese";
}

export function getWaistStatus(
  waistCm: number | undefined,
  sex: Sex,
  population: Population = "south_asian"
): string {
  if (!waistCm || waistCm <= 0) return "Add waist cm";
  const cutoff =
    population === "south_asian"
      ? sex === "male"
        ? 90
        : 80
      : sex === "male"
        ? 102
        : 88;
  return waistCm >= cutoff
    ? `High visceral risk (≥${cutoff} cm)`
    : `Below ${cutoff} cm cutoff`;
}

export function getFaceEnergyLabel(score?: number): {
  label: "Drowsy" | "Active" | "Energetic" | "Not rated";
  badgeClass: "badge-warn" | "badge" | "badge-accent";
} {
  if (score === undefined || !Number.isFinite(score)) {
    return { label: "Not rated", badgeClass: "badge" };
  }
  if (score < 4) return { label: "Drowsy", badgeClass: "badge-warn" };
  if (score < 7) return { label: "Active", badgeClass: "badge" };
  return { label: "Energetic", badgeClass: "badge-accent" };
}

export function detectRecomposition(
  bodyEntries: BodyEntry[],
  photoEntries: PhotoEntry[]
): string | null {
  if (bodyEntries.length < 2) return null;
  const sorted = [...bodyEntries].sort((a, b) => a.date.localeCompare(b.date));
  const first = sorted[0];
  const latest = sorted[sorted.length - 1];
  const weightDelta = latest.weightKg - first.weightKg;
  const waistDelta =
    latest.waistCm && first.waistCm ? latest.waistCm - first.waistCm : null;

  if (Math.abs(weightDelta) <= 1.0 && waistDelta !== null && waistDelta <= -1.5) {
    return `Recomposition detected: weight is steady (${weightDelta >= 0 ? "+" : ""}${weightDelta.toFixed(1)} kg) while waist dropped ${Math.abs(waistDelta).toFixed(1)} cm.`;
  }

  const absPhotos = photoEntries
    .filter(
      (p): p is PhotoEntry & { compositeScore: number } =>
        p.zone === "abs" && p.compositeScore !== null
    )
    .sort((a, b) => a.date.localeCompare(b.date));
  if (absPhotos.length >= 2) {
    const absDelta =
      absPhotos[absPhotos.length - 1].compositeScore -
      absPhotos[0].compositeScore;
    if (Math.abs(weightDelta) <= 1.0 && absDelta >= 5) {
      return `Recomposition detected: weight is steady while your Abs Index rose +${absDelta.toFixed(1)} pts.`;
    }
  }
  return null;
}

export function buildMilestones(
  startKg: number,
  targetKg: number,
  currentEmaKg: number,
  chunkKg = 4
): Milestone[] {
  if (!Number.isFinite(startKg) || !Number.isFinite(targetKg) || startKg === targetKg || chunkKg <= 0) {
    return [];
  }
  const losing = targetKg < startKg;
  const out: Milestone[] = [];
  let cursor = startKg;
  let idx = 1;
  while (losing ? cursor - chunkKg > targetKg : cursor + chunkKg < targetKg) {
    cursor = Math.round((losing ? cursor - chunkKg : cursor + chunkKg) * 10) / 10;
    out.push({
      index: idx++,
      targetKg: cursor,
      reached: losing ? currentEmaKg <= cursor : currentEmaKg >= cursor,
    });
  }
  out.push({
    index: idx,
    targetKg,
    reached: losing ? currentEmaKg <= targetKg : currentEmaKg >= targetKg,
  });
  return out;
}
