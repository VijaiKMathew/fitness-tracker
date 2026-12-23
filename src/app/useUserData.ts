import { useCallback, useEffect, useRef, useState } from "react";
import type { Store, UserData } from "../storage/types";

export interface Actions {
  /** Runs one write; the screen updates only if it succeeds. */
  run(write: () => Promise<unknown>, apply: (data: UserData) => Partial<UserData>): Promise<boolean>;
  reload(): Promise<void>;
  report(message: string): void;
}

const message = (error: unknown) =>
  error instanceof Error && error.message && error.name !== "QuotaExceededError"
    ? error.message
    : "Your latest change was not saved. Storage may be full or blocked.";

export function useUserData(store: Store) {
  const [data, setData] = useState<UserData | null>(null);
  const [error, setError] = useState("");
  const [images, setImages] = useState<Record<string, string>>({});
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const latest = useRef<UserData | null>(null);

  const set = useCallback((next: UserData) => {
    latest.current = next;
    setData(next);
  }, []);

  const reload = useCallback(async () => {
    try {
      set(await store.load());
    } catch (e) {
      setError(message(e));
    }
  }, [store, set]);

  useEffect(() => {
    reload();
  }, [reload]);

  // Writes run one at a time, so quick repeated taps cannot overtake each other.
  const run: Actions["run"] = (write, apply) => {
    const task = queue.current.then(async () => {
      try {
        await write();
        const current = latest.current!;
        set({ ...current, ...apply(current) });
        return true;
      } catch (e) {
        setError(message(e));
        return false;
      }
    });
    queue.current = task;
    return task;
  };

  const ids = data?.photoEntries.map((p) => p.id).join(",") ?? "";
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const next: Record<string, string> = {};
      try {
        for (const id of ids ? ids.split(",") : []) {
          const src = await store.imageSrc(id);
          if (src) next[id] = src;
        }
      } catch {
        setError("Some photos could not be read.");
      }
      if (!cancelled) setImages(next);
    })();
    return () => {
      cancelled = true;
    };
  }, [store, ids]);

  const actions: Actions = { run, reload, report: setError };
  return { data, images, error, actions };
}
