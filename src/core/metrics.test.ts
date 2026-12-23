import { describe, expect, it } from "vitest";
import {
  buildMilestones,
  computeBMI,
  computeCompositeScore,
  computeEMA,
  computeNavyBodyFat,
  computeWHtR,
  detectRecomposition,
  getBMIStatus,
  getFaceEnergyLabel,
  getWaistStatus,
} from "./metrics";

describe("core metrics", () => {
  it("computes BMI accurately", () => {
    expect(computeBMI(75, 175)).toBe(24.5);
    expect(computeBMI(0, 175)).toBeNull();
  });

  it("computes Waist-to-Height Ratio (visceral proxy)", () => {
    expect(computeWHtR(80, 175)).toBe(0.457);
    expect(computeWHtR(undefined, 175)).toBeNull();
  });

  it("computes U.S. Navy body fat % for male and female", () => {
    const male = computeNavyBodyFat({
      sex: "male",
      heightCm: 178,
      waistCm: 84,
      neckCm: 38,
    });
    expect(male).not.toBeNull();
    expect(male!).toBeGreaterThan(10);
    expect(male!).toBeLessThan(25);

    const female = computeNavyBodyFat({
      sex: "female",
      heightCm: 165,
      waistCm: 72,
      neckCm: 32,
      hipCm: 96,
    });
    expect(female).not.toBeNull();
    expect(female!).toBeGreaterThan(15);
    expect(female!).toBeLessThan(35);
  });

  it("computes 4-zone composite score with inverted sub-metrics", () => {
    const perfectAbs = computeCompositeScore("abs", {
      leanness: 10,
      bloating: 0, // inverted -> 10
      definition: 10,
      tightness: 10,
    });
    expect(perfectAbs).toBe(100);

    const worstFace = computeCompositeScore("face", {
      chubbiness: 10, // inverted -> 0
      jawline: 0,
      puffiness: 10, // inverted -> 0
      energy: 0,
      refreshed: 0,
    });
    expect(worstFace).toBe(0);
  });

  it("classifies face energy / alertness into Drowsy, Active, and Energetic", () => {
    expect(getFaceEnergyLabel(2.5).label).toBe("Drowsy");
    expect(getFaceEnergyLabel(5.5).label).toBe("Active");
    expect(getFaceEnergyLabel(8).label).toBe("Energetic");
    expect(getFaceEnergyLabel(undefined).label).toBe("Not rated");
  });

  it("computes 7-day EMA sorted by date", () => {
    const res = computeEMA([
      { date: "2026-12-02", weightKg: 82 },
      { date: "2026-12-01", weightKg: 80 },
    ]);
    expect(res[0].date).toBe("2026-12-01");
    expect(res[0].ema).toBe(80);
    expect(res[1].ema).toBe(80.5);
  });

  it("applies South Asian BMI and waist cutoffs", () => {
    expect(computeBMI(100, 166)).toBe(36.3);
    expect(getBMIStatus(36.3, "south_asian")).toBe("Obese II (Asian)");
    expect(getBMIStatus(24.0, "south_asian")).toBe("Overweight (Asian)");
    expect(getWaistStatus(92, "male", "south_asian")).toContain("≥90 cm");
    expect(getWaistStatus(82, "female", "south_asian")).toContain("≥80 cm");
  });

  it("detects body recomposition when weight is steady and waist drops", () => {
    const msg = detectRecomposition(
      [
        { id: "1", date: "2026-11-01", weightKg: 75, waistCm: 86 },
        { id: "2", date: "2026-12-01", weightKg: 74.8, waistCm: 83.5 },
      ],
      []
    );
    expect(msg).toContain("Recomposition detected");
  });

  it("builds mini-milestones tracked against EMA weight", () => {
    const ms = buildMilestones(100, 88, 94.8, 4);
    expect(ms.map((m) => m.targetKg)).toEqual([96, 92, 88]);
    expect(ms.map((m) => m.reached)).toEqual([true, false, false]);
  });

  it("weighs a new entry more after a longer gap", () => {
    const res = computeEMA([
      { date: "2026-11-01", weightKg: 100 },
      { date: "2026-11-15", weightKg: 98 },
    ]);
    expect(res[1].ema).toBe(98.04); // alpha = 1 - 0.75^14
  });

  it("has no composite score until every sub-metric is rated", () => {
    expect(computeCompositeScore("biceps", {})).toBeNull();
    expect(computeCompositeScore("biceps", { size: 5, vascularity: 5 })).toBeNull();
    expect(computeCompositeScore("biceps", { size: 5, vascularity: 5, separation: 5 })).toBe(50);
  });
});
