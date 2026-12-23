import type { Store, UserData } from "../storage/types";
import type { Actions } from "./useUserData";

export type Section = "today" | "capture" | "compare" | "vault" | "log" | "trends";

export interface ViewProps {
  store: Store;
  data: UserData;
  images: Record<string, string>;
  actions: Actions;
  blur: boolean;
  go: (section: Section) => void;
}
