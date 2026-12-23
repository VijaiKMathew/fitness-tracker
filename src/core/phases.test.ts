import { describe, expect, it } from "vitest";
import { parseBackup } from "./backup";
import { computeStreak, daysUntilCheckIn, officialOnly, withDefaults } from "./habits";
import { buildMilestones, type PhotoEntry } from "./metrics";
import { qualityWarnings } from "./quality";

const photo = (date: string, albumType?: PhotoEntry["albumType"]): PhotoEntry => ({
  id: date, date, zone: "abs", context: "other", albumType, scores: {}, compositeScore: null,
});

describe("habits", () => {
  const day = (...dates: string[]) => Object.fromEntries(dates.map((d) => [d, ["Drank Water"]]));
  it("counts back from today and ignores an unfinished today", () => {
    expect(computeStreak(day("2026-12-21", "2026-12-22"), "2026-12-23")).toBe(2);
    expect(computeStreak({}, "2026-12-23")).toBe(0);
  });
  it("freezes one missed day but not two in a row", () => {
    expect(computeStreak(day("2026-12-20", "2026-12-22", "2026-12-23"), "2026-12-23")).toBe(3);
    expect(computeStreak(day("2026-12-19", "2026-12-22", "2026-12-23"), "2026-12-23")).toBe(2);
  });
});

describe("photo rules", () => {
  it("keeps only official photos, treating old entries as official", () => {
    expect(officialOnly([photo("2026-01-01"), photo("2026-01-02", "motivation_pump")])).toHaveLength(1);
  });
  it("says when the next check-in is due", () => {
    expect(daysUntilCheckIn([photo("2026-12-20")], 14, "2026-12-23")).toBe(11);
    expect(daysUntilCheckIn([], 14, "2026-12-23")).toBe(0);
  });
  it("flags a dark flat image", () => {
    expect(qualityWarnings(new Uint8ClampedArray(16 * 16 * 4), 16, 16)).toHaveLength(2);
  });
});

describe("milestones and compatibility", () => {
  it("steps down to the target and marks reached ones", () => {
    const ms = buildMilestones(100, 90, 95, 4);
    expect(ms.map((m) => m.targetKg)).toEqual([96, 92, 90]);
    expect(ms.map((m) => m.reached)).toEqual([true, false, false]);
  });
  it("fills preference defaults and still reads old backups", () => {
    expect(withDefaults({ photoOnlyMode: true }).checkInCadenceDays).toBe(14);
    const old = { version: 1, profile: { heightCm: 170, sex: "male" }, bodyEntries: [], photoEntries: [] };
    expect(parseBackup(JSON.stringify(old)).preferences).toBeUndefined();
  });
});
