import { withDefaults, type Preferences } from "../core/habits";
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

const prefsKey = (uid: string) => `physiquelog_${uid}_prefs_v1`;

export function loadPreferences(uid: string): Preferences {
  try {
    return withDefaults(JSON.parse(localStorage.getItem(prefsKey(uid)) ?? "null"));
  } catch {
    return withDefaults(null);
  }
}

export function savePreferences(uid: string, preferences: Preferences): void {
  localStorage.setItem(prefsKey(uid), JSON.stringify(preferences));
}

/** Profiles the user made in this browser; demo profiles are never imported. */
export function listOwnProfiles(): LocalUser[] {
  const demo = new Set(SEED_USERS.map((s) => s.user.id));
  return localStorage.getItem(USERS_KEY) ? loadUsers().filter((u) => !demo.has(u.id)) : [];
}

/** Removes one profile's records and any images no other profile uses. */
export async function removeLocalProfile(uid: string): Promise<void> {
  const shared = photoIdsUsedByOthers(uid);
  await deleteImages(loadPhotoMeta(uid).map((p) => p.id).filter((id) => !shared.has(id)));
  for (const key of [profileKey(uid), bodyKey(uid), photoMetaKey(uid), habitsKey(uid), prefsKey(uid)])
    localStorage.removeItem(key);
  saveUsers(loadUsers().filter((u) => u.id !== uid));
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

// A quota failure can abort a transaction without firing onerror, so handle both.
async function writeImages(change: (store: IDBObjectStore) => void): Promise<void> {
  const db = await openImageDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
    change(tx.objectStore(STORE_NAME));
  });
}

export function saveImages(images: Record<string, string>): Promise<void> {
  return writeImages((store) => {
    for (const [id, dataUrl] of Object.entries(images)) store.put(dataUrl, id);
  });
}

export function saveImageData(id: string, dataUrl: string): Promise<void> {
  return saveImages({ [id]: dataUrl });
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

export function deleteImages(ids: string[]): Promise<void> {
  return writeImages((store) => {
    for (const id of ids) store.delete(id);
  });
}

export async function ensureSeedUsers(): Promise<LocalUser[]> {
  if (!localStorage.getItem(SEEDED_KEY)) {
    // Seeding may be a retry after a failure, so never overwrite what exists.
    const demoIds = new Set(SEED_USERS.map((s) => s.user.id));
    const own = localStorage.getItem(USERS_KEY)
      ? loadUsers().filter((u) => !demoIds.has(u.id))
      : [];
    const users = [...SEED_USERS.map((s) => s.user), ...own];
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
    for (const s of SEED_USERS) {
      const absent = (key: string) => localStorage.getItem(key) === null;
      if (absent(profileKey(s.user.id))) saveProfile(s.user.id, s.profile);
      if (absent(bodyKey(s.user.id))) saveBodyEntries(s.user.id, s.bodyEntries);
      if (absent(photoMetaKey(s.user.id))) savePhotoMeta(s.user.id, s.photoEntries);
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
    // Ensure all synthetic demo photo images exist in IndexedDB (e.g. after seed updates)
    for (const p of s.photoEntries) {
      const stored = await loadImageData(p.id);
      if (!stored) {
        await saveImageData(p.id, p.imageDataUrl);
      }
    }
    // If Arjun/Karthik still hold the old pre-synthetic seed without matching IDs, refresh demo metadata
    const hasSeedPhoto = saved.some((p) => s.photoEntries.some((sp) => sp.id === p.id));
    if (s.photoEntries.length > 0 && !hasSeedPhoto && (s.user.id === "arjun" || s.user.id === "karthik")) {
      saveBodyEntries(s.user.id, s.bodyEntries);
      savePhotoMeta(s.user.id, s.photoEntries);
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

/** Photo ids that other profiles point at; their images must not be deleted. */
export function photoIdsUsedByOthers(uid: string): Set<string> {
  return new Set(
    loadUsers()
      .filter((u) => u.id !== uid)
      .flatMap((u) => loadPhotoMeta(u.id).map((p) => p.id))
  );
}

/** Writes all of a profile's records, or restores the previous ones if any write fails. */
export function replaceUserData(
  uid: string,
  profile: Profile,
  bodyEntries: BodyEntry[],
  photoEntries: PhotoEntry[],
  habits?: Record<string, string[]>,
  preferences?: Preferences
): void {
  const keys = [profileKey(uid), bodyKey(uid), photoMetaKey(uid), habitsKey(uid), prefsKey(uid)];
  const previous = keys.map((k) => localStorage.getItem(k));
  try {
    saveProfile(uid, profile);
    saveBodyEntries(uid, bodyEntries);
    savePhotoMeta(uid, photoEntries);
    if (habits) saveHabits(uid, habits);
    if (preferences) savePreferences(uid, preferences);
  } catch (error) {
    keys.forEach((k) => localStorage.removeItem(k));
    previous.forEach((value, i) => {
      if (value !== null) localStorage.setItem(keys[i], value);
    });
    throw error;
  }
}
