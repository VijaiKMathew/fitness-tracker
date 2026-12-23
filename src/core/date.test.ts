import { describe, expect, it } from "vitest";
import { todayLocalISO } from "./date";

// @ts-expect-error `process` exists under Vitest; the app has no Node types.
process.env.TZ = "Asia/Kolkata";

describe("todayLocalISO", () => {
  it("returns the local date before 05:30 IST, when UTC is still on the previous day", () => {
    const early = new Date("2026-12-23T03:00:00+05:30");
    expect(early.toISOString().slice(0, 10)).toBe("2026-12-22");
    expect(todayLocalISO(early)).toBe("2026-12-23");
  });
});
