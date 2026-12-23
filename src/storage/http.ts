import { buildExportBundle, type Backup } from "../core/backup";
import { withDefaults } from "../core/habits";
import { computeCompositeScore, type BodyEntry, type PhotoEntry, type Profile } from "../core/metrics";
import type { ImportResult, Store, Suggestion } from "./types";

const SESSION_FLAG = "physiquelog_session_v1";

export interface Account {
  id: string;
  email: string;
}

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

const OFFLINE = "The local server is not reachable. Start it with: npm run api";

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, init);
  } catch {
    throw new ApiError(OFFLINE, 0);
  }
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    const detail = typeof body?.detail === "string" ? body.detail : null;
    if (!detail && res.status >= 500) throw new ApiError(OFFLINE, res.status);
    throw new ApiError(detail ?? "The server could not accept that. Check the values.", res.status);
  }
  return (res.status === 204 ? undefined : await res.json()) as T;
}

const send = <T>(method: string, path: string, body?: unknown) =>
  call<T>(path, {
    method,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

export const hasSession = () => localStorage.getItem(SESSION_FLAG) === "1";

export async function authenticate(kind: "login" | "register", email: string, password: string) {
  const account = await send<Account>("POST", `/auth/${kind}`, { email, password });
  localStorage.setItem(SESSION_FLAG, "1");
  return account;
}

export async function restoreSession(): Promise<Account | null> {
  if (!hasSession()) return null;
  try {
    return await call<Account>("/auth/me");
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) localStorage.removeItem(SESSION_FLAG);
    return null;
  }
}

export async function signOut() {
  localStorage.removeItem(SESSION_FLAG);
  await send("POST", "/auth/logout").catch(() => {});
}

export async function deleteAccount(password: string) {
  await send("DELETE", "/account", { password });
  localStorage.removeItem(SESSION_FLAG);
}

export async function changePassword(currentPassword: string, newPassword: string) {
  await send("POST", "/auth/change-password", { currentPassword, newPassword });
}

/** Sends a backup to the account. "merge" only adds, so it is safe to repeat. */
export function importBackup(backup: Backup, mode: "merge" | "replace") {
  return send<ImportResult>("POST", `/import?mode=${mode}`, buildExportBundle(backup));
}

const toDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

const imagePath = (id: string) => `/api/photos/${encodeURIComponent(id)}/image`;

export function createServerStore(account: Account): Store {
  const item = (base: string, id: string) => `${base}/${encodeURIComponent(id)}`;
  return {
    mode: "server",
    userId: account.id,
    userName: account.email,
    async load() {
      const [stored, bodyEntries, photos, habits] = await Promise.all([
        call<{ profile: Profile | null; preferences: object | null }>("/profile"),
        call<BodyEntry[]>("/body"),
        call<PhotoEntry[]>("/photos"),
        call<Record<string, string[]>>("/habits"),
      ]);
      return {
        profile: stored.profile ?? { heightCm: 166, sex: "male", population: "south_asian" },
        preferences: withDefaults(stored.preferences),
        bodyEntries,
        photoEntries: photos.map((p) => ({ ...p, compositeScore: computeCompositeScore(p.zone, p.scores) })),
        habits,
      };
    },
    saveProfile: (profile) => send("PUT", "/profile", { profile }),
    savePreferences: (preferences) => send("PUT", "/profile", { preferences }),
    createBody: (entry) => send("POST", "/body", entry),
    updateBody: (entry) => send("PATCH", item("/body", entry.id), entry),
    deleteBody: (id) => send("DELETE", item("/body", id)),
    async createPhoto(entry, dataUrl) {
      const form = new FormData();
      form.set("meta", JSON.stringify(entry));
      form.set("file", await (await fetch(dataUrl)).blob(), "photo");
      await call("/photos", { method: "POST", body: form });
    },
    updatePhoto: (entry) => send("PATCH", item("/photos", entry.id), entry),
    deletePhoto: (id) => send("DELETE", item("/photos", id)),
    imageSrc: async (id) => imagePath(id),
    async imageData(id) {
      const res = await fetch(imagePath(id));
      return res.ok ? toDataUrl(await res.blob()) : undefined;
    },
    setHabits: (date, items) => send("PUT", `/habits/${date}`, { items }),
    replaceAll: (backup) => importBackup(backup, "replace"),
    suggest: (photoId) => send<Suggestion>("POST", `${item("/photos", photoId)}/suggest`),
  };
}
