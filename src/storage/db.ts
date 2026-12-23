import type { BodyEntry, PhotoEntry, Profile } from "../core/metrics";
import { SEED_USERS, type LocalUser } from "./seed";

const USERS_KEY = "physiquelog_users_v1";
const ACTIVE_USER_KEY = "physiquelog_active_user_v1";
const SEEDED_KEY = "physiquelog_seeded_v1";
const DB_NAME = "physiquelog_photos_db";
const STORE_NAME = "images";

const profileKey = (uid: string) => `physiquelog_${uid}_profile_v1`;
const bodyKey = (uid: string) => `physiquelog_${uid}_body_v1`;
const photoMetaKey = (uid: string) => `physiquelog_${uid}_photo_meta_v1`;
const habitsKey = (uid: string) => `physiquelog_${uid}_habits_v1`;

export function loadHabits(uid: string): Record<string, string[]> {
  try {
    const raw = localStorage.getItem(habitsKey(uid));
    if (raw) return JSON.parse(raw) as Record<string, string[]>;
  } catch {
    // ignore
  }
  return {};
}

export function saveHabits(uid: string, habits: Record<string, string[]>): void {
  localStorage.setItem(habitsKey(uid), JSON.stringify(habits));
}

function openImageDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveImageData(id: string, dataUrl: string): Promise<void> {
  const db = await openImageDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).put(dataUrl, id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadImageData(id: string): Promise<string | undefined> {
  const db = await openImageDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const req = tx.objectStore(STORE_NAME).get(id);
    req.onsuccess = () => resolve(req.result as string | undefined);
    req.onerror = () => reject(req.error);
  });
}

export async function deleteImageData(id: string): Promise<void> {
  const db = await openImageDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function ensureSeedUsers(): Promise<LocalUser[]> {
  if (!localStorage.getItem(SEEDED_KEY)) {
    const users = SEED_USERS.map((s) => s.user);
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
    for (const s of SEED_USERS) {
      saveProfile(s.user.id, s.profile);
      saveBodyEntries(s.user.id, s.bodyEntries);
      savePhotoMeta(s.user.id, s.photoEntries);
      for (const p of s.photoEntries) {
        await saveImageData(p.id, p.imageDataUrl);
      }
    }
    localStorage.setItem(SEEDED_KEY, "true");
    return users;
  }
  const existing = loadUsers();
  // Backfill new demo face energy scores without touching custom user data
  for (const s of SEED_USERS) {
    const seedFaceById = new Map(
      s.photoEntries.filter((p) => p.zone === "face").map((p) => [p.id, p])
    );
    if (seedFaceById.size === 0) continue;
    const saved = loadPhotoMeta(s.user.id);
    let changed = false;
    const patched = saved.map((p) => {
      const seedMatch = seedFaceById.get(p.id);
      if (seedMatch && p.scores.energy === undefined) {
        changed = true;
        return {
          ...p,
          scores: { ...seedMatch.scores },
          compositeScore: seedMatch.compositeScore,
          notes: seedMatch.notes,
        };
      }
      return p;
    });
    if (changed) {
      savePhotoMeta(s.user.id, patched);
      for (const p of seedFaceById.values()) {
        await saveImageData(p.id, p.imageDataUrl);
      }
    }
  }
  return existing;
}

export function loadUsers(): LocalUser[] {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    if (raw) return JSON.parse(raw) as LocalUser[];
  } catch {
    // ignore
  }
  return SEED_USERS.map((s) => s.user);
}

export function saveUsers(users: LocalUser[]): void {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

export function loadActiveUserId(): string | null {
  return localStorage.getItem(ACTIVE_USER_KEY);
}

export function saveActiveUserId(uid: string | null): void {
  if (uid) localStorage.setItem(ACTIVE_USER_KEY, uid);
  else localStorage.removeItem(ACTIVE_USER_KEY);
}

export function loadProfile(uid: string): Profile {
  try {
    const raw = localStorage.getItem(profileKey(uid));
    if (raw) return JSON.parse(raw) as Profile;
  } catch {
    // ignore
  }
  return {
    heightCm: 166,
    sex: "male",
    age: 32,
    population: "south_asian",
    targetWeightKg: 68,
  };
}

export function saveProfile(uid: string, profile: Profile): void {
  localStorage.setItem(profileKey(uid), JSON.stringify(profile));
}

export function loadBodyEntries(uid: string): BodyEntry[] {
  try {
    const raw = localStorage.getItem(bodyKey(uid));
    if (raw) return JSON.parse(raw) as BodyEntry[];
  } catch {
    // ignore
  }
  return [];
}

export function saveBodyEntries(uid: string, entries: BodyEntry[]): void {
  localStorage.setItem(bodyKey(uid), JSON.stringify(entries));
}

export function loadPhotoMeta(uid: string): PhotoEntry[] {
  try {
    const raw = localStorage.getItem(photoMetaKey(uid));
    if (raw) return JSON.parse(raw) as PhotoEntry[];
  } catch {
    // ignore
  }
  return [];
}

export function savePhotoMeta(uid: string, entries: PhotoEntry[]): void {
  const stripped = entries.map(({ imageDataUrl: _omit, ...rest }) => rest);
  localStorage.setItem(photoMetaKey(uid), JSON.stringify(stripped));
}

export interface ExportBundle {
  version: 1;
  exportedAt: string;
  profile: Profile;
  bodyEntries: BodyEntry[];
  photoEntries: PhotoEntry[];
}

export function buildExportBundle(
  profile: Profile,
  bodyEntries: BodyEntry[],
  photoEntries: PhotoEntry[]
): ExportBundle {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    profile,
    bodyEntries,
    photoEntries: photoEntries.map(({ imageDataUrl: _omit, ...rest }) => rest),
  };
}
