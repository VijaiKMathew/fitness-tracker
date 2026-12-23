import type { PhotoEntry } from "../core/metrics";
import * as db from "./db";
import type { LocalUser } from "./seed";
import type { Store } from "./types";

export * from "./db";
export type { LocalUser };

export function createLocalStore(user: LocalUser): Store {
  const uid = user.id;
  const body = () => db.loadBodyEntries(uid);
  const photos = () => db.loadPhotoMeta(uid);
  return {
    mode: "local",
    userId: uid,
    userName: user.name,
    async load() {
      return {
        profile: db.loadProfile(uid),
        preferences: db.loadPreferences(uid),
        bodyEntries: body(),
        photoEntries: photos(),
        habits: db.loadHabits(uid),
      };
    },
    async saveProfile(profile) {
      db.saveProfile(uid, profile);
    },
    async savePreferences(preferences) {
      db.savePreferences(uid, preferences);
    },
    async createBody(entry) {
      db.saveBodyEntries(uid, [...body(), entry]);
    },
    async updateBody(entry) {
      db.saveBodyEntries(uid, body().map((e) => (e.id === entry.id ? entry : e)));
    },
    async deleteBody(id) {
      db.saveBodyEntries(uid, body().filter((e) => e.id !== id));
    },
    async createPhoto(entry, dataUrl) {
      await db.saveImageData(entry.id, dataUrl);
      db.savePhotoMeta(uid, [...photos(), entry]);
    },
    async updatePhoto(entry) {
      db.savePhotoMeta(uid, photos().map((p) => (p.id === entry.id ? entry : p)));
    },
    async deletePhoto(id) {
      if (!db.photoIdsUsedByOthers(uid).has(id)) await db.deleteImages([id]);
      db.savePhotoMeta(uid, photos().filter((p) => p.id !== id));
    },
    imageSrc: db.loadImageData,
    imageData: db.loadImageData,
    async setHabits(date, items) {
      db.saveHabits(uid, { ...db.loadHabits(uid), [date]: items });
    },
    async replaceAll(backup) {
      const current = photos();
      // New ids, so two profiles never share a stored image.
      const images: Record<string, string> = {};
      const next: PhotoEntry[] = [];
      const skipped = [];
      for (const p of backup.photoEntries) {
        const id = crypto.randomUUID();
        const data =
          backup.images[p.id] ??
          (current.some((old) => old.id === p.id) ? await db.loadImageData(p.id) : undefined);
        if (data) images[id] = data;
        else skipped.push({ id, date: p.date, reason: "No image in the file." });
        next.push({ ...p, id });
      }
      await db.saveImages(images);
      try {
        db.replaceUserData(uid, backup.profile, backup.bodyEntries, next, backup.habits, backup.preferences);
      } catch (error) {
        await db.deleteImages(Object.keys(images)).catch(() => {});
        throw error;
      }
      const shared = db.photoIdsUsedByOthers(uid);
      await db.deleteImages(current.map((p) => p.id).filter((id) => !shared.has(id)));
      return { added: { body: backup.bodyEntries.length, photos: next.length }, skipped };
    },
  };
}
