import type { PhotoEntry } from "./metrics";

export const HABIT_OPTIONS = [
  "Walked 10 min",
  "Micro-Workout 5 min",
  "Drank Water",
  "Protein Meal",
  "Planned Rest Day",
];

export const MICRO_MENU = [
  { minutes: 2, label: "2 min: stand up, 10 wall push-ups, stretch" },
  { minutes: 5, label: "5 min: squats, incline push-ups, 30 s plank" },
  { minutes: 10, label: "10 min: brisk walk or two rounds of the 5-minute set" },
];

export const CONTEXT_CHIPS = [
  "Morning Fasted",
  "High Sodium",
  "Low Sleep",
  "Walked",
  "Bloated",
  "Rest Day",
];

export interface Preferences {
  photoOnlyMode: boolean;
  hideBmiWeight: boolean;
  streaksEnabled: boolean;
  discreetMode: boolean;
  checkInCadenceDays: number;
  rewardLabel?: string;
}

export const DEFAULT_PREFERENCES: Preferences = {
  photoOnlyMode: false,
  hideBmiWeight: false,
  streaksEnabled: false,
  discreetMode: false,
  checkInCadenceDays: 14,
};

export function withDefaults(raw: Record<string, unknown> | Partial<Preferences> | null | undefined): Preferences {
  const r = (raw ?? {}) as Partial<Preferences>;
  const days = Number(r.checkInCadenceDays);
  return {
    photoOnlyMode: r.photoOnlyMode === true,
    hideBmiWeight: r.hideBmiWeight === true,
    streaksEnabled: r.streaksEnabled === true,
    discreetMode: r.discreetMode === true,
    checkInCadenceDays: Number.isFinite(days) && days >= 1 ? Math.round(days) : 14,
    rewardLabel: typeof r.rewardLabel === "string" && r.rewardLabel ? r.rewardLabel : undefined,
  };
}

const shiftDay = (date: string, delta: number) =>
  new Date(Date.parse(date) + delta * 86_400_000).toISOString().slice(0, 10);

/**
 * Days with at least one win, counted back from today. One missed day in any
 * seven is frozen (forgiven), and an unfinished today never breaks a streak.
 */
export function computeStreak(habits: Record<string, string[]>, today: string): number {
  const active = (d: string) => (habits[d]?.length ?? 0) > 0;
  let day = active(today) ? today : shiftDay(today, -1);
  let streak = 0;
  let sinceFreeze = 7;
  for (;;) {
    if (active(day)) {
      streak += 1;
      sinceFreeze += 1;
    } else if (streak > 0 && sinceFreeze >= 6 && active(shiftDay(day, -1))) {
      sinceFreeze = 0;
    } else break;
    day = shiftDay(day, -1);
  }
  return streak;
}

/** Trends use official baseline photos; older entries without an album count as official. */
export const officialOnly = (photos: PhotoEntry[]) =>
  photos.filter((p) => (p.albumType ?? "official") === "official");

/** Days until the next photo check-in is due; 0 or less means due now. */
export function daysUntilCheckIn(photos: PhotoEntry[], cadence: number, today: string): number {
  const last = officialOnly(photos).map((p) => p.date).sort().pop();
  if (!last) return 0;
  return cadence - Math.round((Date.parse(today) - Date.parse(last)) / 86_400_000);
}
