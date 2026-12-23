import { describe, expect, it } from "vitest";
import { buildExportBundle, parseBackup, type Backup } from "./backup";

const data: Backup = {
  profile: { heightCm: 166, sex: "male", population: "south_asian" },
  bodyEntries: [{ id: "b1", date: "2026-12-01", weightKg: 95 }],
  photoEntries: [
    {
      id: "p1",
      date: "2026-12-01",
      zone: "biceps",
      context: "other",
      albumType: "motivation_pump",
      cameraType: "front_close",
      scores: { size: 5, vascularity: 5 },
      compositeScore: null,
    },
  ],
  images: { p1: "data:image/png;base64,AAAA" },
  habits: { "2026-12-01": ["Drank Water"] },
};
const file = (change: Record<string, unknown> = {}) =>
  JSON.stringify({ ...buildExportBundle(data), ...change });

describe("backup", () => {
  it("round-trips entries, images, habits and photo fields", () => {
    const parsed = parseBackup(file());
    expect(parsed.images).toEqual(data.images);
    expect(parsed.habits).toEqual(data.habits);
    expect(parsed.photoEntries[0]).toMatchObject({
      albumType: "motivation_pump",
      cameraType: "front_close",
      compositeScore: null,
    });
  });

  it("accepts version 1 files, which have no images or habits", () => {
    const parsed = parseBackup(file({ version: 1, images: undefined, habits: undefined }));
    expect(parsed.images).toEqual({});
    expect(parsed.habits).toBeUndefined();
  });

  it.each([
    ["not JSON", "nope"],
    ["an empty object", "{}"],
    ["a junk body entry", file({ bodyEntries: [{ junk: true }] })],
    ["a duplicated id", file({ bodyEntries: [data.bodyEntries[0], data.bodyEntries[0]] })],
    ["an unknown zone", file({ photoEntries: [{ ...data.photoEntries[0], zone: "legs" }] })],
    ["a score out of range", file({ photoEntries: [{ ...data.photoEntries[0], scores: { size: 11 } }] })],
    ["a remote image", file({ images: { p1: "https://example.test/a.png" } })],
  ])("rejects %s as a whole", (_name, text) => {
    expect(() => parseBackup(text)).toThrow(/Nothing was changed/);
  });
});
