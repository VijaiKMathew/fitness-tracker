import type { Backup, Habits } from "../core/backup";
import type { Preferences } from "../core/habits";
import type { BodyEntry, PhotoEntry, Profile } from "../core/metrics";

export interface UserData {
  profile: Profile;
  preferences: Preferences;
  bodyEntries: BodyEntry[];
  photoEntries: PhotoEntry[];
  habits: Habits;
}

export interface ImportResult {
  added: { body: number; photos: number };
  skipped: Array<{ id: string; date: string; reason: string }>;
}

export interface Suggestion {
  photoId: string;
  scores: Record<string, number>;
  model: string;
}

/** Everything the screens need. Each write touches one record, never a whole list. */
export interface Store {
  mode: "local" | "server";
  userId: string;
  userName: string;
  load(): Promise<UserData>;
  saveProfile(profile: Profile): Promise<void>;
  savePreferences(preferences: Preferences): Promise<void>;
  createBody(entry: BodyEntry): Promise<void>;
  updateBody(entry: BodyEntry): Promise<void>;
  deleteBody(id: string): Promise<void>;
  createPhoto(entry: PhotoEntry, dataUrl: string): Promise<void>;
  updatePhoto(entry: PhotoEntry): Promise<void>;
  deletePhoto(id: string): Promise<void>;
  /** Something an <img> can show. */
  imageSrc(id: string): Promise<string | undefined>;
  /** A data URL, for backups. */
  imageData(id: string): Promise<string | undefined>;
  setHabits(date: string, items: string[]): Promise<void>;
  replaceAll(backup: Backup): Promise<ImportResult>;
  /** Only the server can reach the local AI. */
  suggest?(photoId: string): Promise<Suggestion>;
}
