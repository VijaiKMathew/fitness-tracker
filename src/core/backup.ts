import {
  CONTEXT_LABELS,
  ZONE_META,
  computeCompositeScore,
  type BodyEntry,
  type PhotoEntry,
  type Profile,
} from "./metrics";
import { withDefaults, type Preferences } from "./habits";

/** One limit for both directions, so anything exported without a warning imports. */
export const MAX_BACKUP_BYTES = 200 * 1024 * 1024;

export interface ExportBundle {
  version: 2;
  exportedAt: string;
  profile: Profile;
  bodyEntries: BodyEntry[];
  photoEntries: PhotoEntry[];
  images: Record<string, string>; // photo id -> data URL
  habits: Habits;
  preferences?: Preferences;
}

export interface Backup {
  profile: Profile;
  bodyEntries: BodyEntry[];
  photoEntries: PhotoEntry[];
  images: Record<string, string>;
  /** Undefined when the file predates habit tracking: keep the current ones. */
  habits?: Habits;
  preferences?: Preferences;
}

export type Habits = Record<string, string[]>;

export function buildExportBundle(data: Backup): ExportBundle {
  return {
    version: 2,
    exportedAt: new Date().toISOString(),
    profile: data.profile,
    bodyEntries: data.bodyEntries,
    photoEntries: data.photoEntries.map(({ imageDataUrl: _omit, ...rest }) => rest),
    images: data.images,
    habits: data.habits ?? {},
    preferences: data.preferences,
  };
}

type Obj = Record<string, unknown>;

function fail(what: string): never {
  throw new Error(`Invalid backup: ${what}. Nothing was changed.`);
}
const isObj = (v: unknown): v is Obj =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const isText = (v: unknown): v is string => typeof v === "string" && v.length > 0;
const isDate = (v: unknown): v is string =>
  typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
const isMissing = (v: unknown) => v === undefined || v === null;

function optionalNumber(o: Obj, key: string, where: string): number | undefined {
  const v = o[key];
  if (isMissing(v)) return undefined;
  return isNum(v) ? v : fail(`${where} has a non-numeric ${key}`);
}
const optionalText = (v: unknown) => (isText(v) ? v : undefined);

function parseProfile(v: unknown): Profile {
  if (!isObj(v)) fail("profile is missing");
  if (!isNum(v.heightCm) || v.heightCm < 0) fail("profile height");
  if (v.sex !== "male" && v.sex !== "female") fail("profile sex");
  if (!isMissing(v.population) && v.population !== "global" && v.population !== "south_asian")
    fail("profile cutoff set");
  return {
    heightCm: v.heightCm,
    sex: v.sex,
    age: optionalNumber(v, "age", "profile"),
    population: v.population === "global" ? "global" : "south_asian",
    targetWeightKg: optionalNumber(v, "targetWeightKg", "profile"),
  };
}

function parseBody(v: unknown, i: number): BodyEntry {
  const where = `body entry ${i + 1}`;
  if (!isObj(v) || !isText(v.id) || !isDate(v.date)) fail(where);
  if (!isNum(v.weightKg) || v.weightKg <= 0) fail(`${where} weight`);
  return {
    id: v.id,
    date: v.date,
    weightKg: v.weightKg,
    waistCm: optionalNumber(v, "waistCm", where),
    neckCm: optionalNumber(v, "neckCm", where),
    hipCm: optionalNumber(v, "hipCm", where),
    chestCm: optionalNumber(v, "chestCm", where),
    bicepLeftCm: optionalNumber(v, "bicepLeftCm", where),
    bicepRightCm: optionalNumber(v, "bicepRightCm", where),
    notes: optionalText(v.notes),
    tags: parseTags(v.tags),
  };
}

const parseTags = (v: unknown) =>
  Array.isArray(v) && v.every(isText) && v.length ? (v as string[]) : undefined;

function parsePhoto(v: unknown, i: number): PhotoEntry {
  const where = `photo entry ${i + 1}`;
  if (!isObj(v) || !isText(v.id) || !isDate(v.date)) fail(where);
  const zone = v.zone as PhotoEntry["zone"];
  const context = v.context as PhotoEntry["context"];
  if (!Object.hasOwn(ZONE_META, zone)) fail(`${where} zone`);
  if (!Object.hasOwn(CONTEXT_LABELS, context)) fail(`${where} context`);
  if (!isObj(v.scores)) fail(`${where} scores`);
  const scores: Record<string, number> = {};
  for (const [key, score] of Object.entries(v.scores)) {
    if (!isNum(score) || score < 0 || score > 10) fail(`${where} score ${key}`);
    scores[key] = score;
  }
  return {
    id: v.id,
    date: v.date,
    zone,
    context,
    scores,
    compositeScore: computeCompositeScore(zone, scores),
    notes: optionalText(v.notes),
    lighting: optionalText(v.lighting),
    tags: parseTags(v.tags),
    scoreSource: v.scoreSource === "ai_accepted" ? "ai_accepted" : undefined,
    ...parseCapture(v, where),
  };
}

function parseCapture(v: Obj, where: string): Pick<PhotoEntry, "albumType" | "cameraType"> {
  const out: Pick<PhotoEntry, "albumType" | "cameraType"> = {};
  if (!isMissing(v.albumType)) {
    if (v.albumType !== "official" && v.albumType !== "motivation_pump") fail(`${where} album`);
    out.albumType = v.albumType;
  }
  if (!isMissing(v.cameraType)) {
    if (v.cameraType !== "rear_distance" && v.cameraType !== "front_close" && v.cameraType !== "imported")
      fail(`${where} camera`);
    out.cameraType = v.cameraType;
  }
  return out;
}

function parseHabits(v: unknown): Habits | undefined {
  if (v === undefined) return undefined;
  if (!isObj(v)) fail("habits");
  const out: Habits = {};
  for (const [date, list] of Object.entries(v)) {
    if (!isDate(date) || !Array.isArray(list) || !list.every(isText)) fail("habits");
    out[date] = list as string[];
  }
  return out;
}

function parseList<T extends { id: string }>(
  v: unknown,
  name: string,
  parse: (item: unknown, i: number) => T
): T[] {
  if (!Array.isArray(v)) fail(`${name} is missing`);
  const list = v.map(parse);
  if (new Set(list.map((e) => e.id)).size !== list.length) fail(`${name} repeats an id`);
  return list;
}

/** Validates the whole file before anything is applied. Accepts versions 1 and 2. */
export function parseBackup(text: string): Backup {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    fail("the file is not JSON");
  }
  if (!isObj(raw) || (raw.version !== 1 && raw.version !== 2)) fail("unknown format");
  const images: Record<string, string> = {};
  if (raw.version === 2) {
    if (!isObj(raw.images)) fail("images are missing");
    for (const [id, url] of Object.entries(raw.images)) {
      if (
        typeof url !== "string" ||
        (!url.startsWith("data:image/") && !url.startsWith("/synthetic/"))
      )
        fail("an image");
      images[id] = url;
    }
  }
  return {
    profile: parseProfile(raw.profile),
    bodyEntries: parseList(raw.bodyEntries, "body entries", parseBody),
    photoEntries: parseList(raw.photoEntries, "photo entries", parsePhoto),
    images,
    habits: parseHabits(raw.habits),
    preferences: isObj(raw.preferences) ? withDefaults(raw.preferences) : undefined,
  };
}
