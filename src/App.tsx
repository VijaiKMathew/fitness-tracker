import { Suspense, lazy, useEffect, useState } from "react";
import { Activity, Camera, Eye, EyeOff, Home, Images, LogOut, Scale, Settings as Gear, SlidersHorizontal, TrendingUp } from "lucide-react";
import type { Section, ViewProps } from "./app/types";
import { useUserData } from "./app/useUserData";
import { Auth } from "./features/Auth";
import { Capture } from "./features/Capture";
import { Compare } from "./features/Compare";
import { Log } from "./features/Log";
import { Settings } from "./features/Settings";
import { Today } from "./features/Today";
import { Vault } from "./features/Vault";
import { createServerStore, restoreSession, signOut } from "./storage/http";
import {
  createLocalStore,
  ensureSeedUsers,
  loadActiveUserId,
  loadUsers,
  saveActiveUserId,
  saveUsers,
  type LocalUser,
} from "./storage/local";
import type { Store } from "./storage/types";

// The charts library is large, so load it only when Trends is opened.
const Trends = lazy(() => import("./features/Trends"));

const SECTIONS = [
  ["today", "Today", Home, Today],
  ["capture", "Capture", Camera, Capture],
  ["compare", "Compare", SlidersHorizontal, Compare],
  ["vault", "Vault", Images, Vault],
  ["log", "Log", Scale, Log],
  ["trends", "Trends", TrendingUp, Trends],
] as const;

function Workspace({ store, onSignOut }: { store: Store; onSignOut: () => void }) {
  const { data, images, error, actions } = useUserData(store);
  const [section, setSection] = useState<Section>("today");
  const [blur, setBlur] = useState(true);
  const [settings, setSettings] = useState(false);
  const View = SECTIONS.find(([id]) => id === section)![3];
  const props: ViewProps | null = data && { store, data, images, actions, blur, go: setSection };

  const discreet = data?.preferences.discreetMode === true;

  useEffect(() => {
    document.title = discreet
      ? "Daily Notes"
      : "PhysiqueLog — Local-First Fitness & 4-Zone Progress Tracker";
  }, [discreet]);

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <Activity size={24} color="#1f5f4a" />
          <div>
            <h1>{discreet ? "Daily Notes" : "PhysiqueLog"}</h1>
            <div className="brand-sub">{store.userName}</div>
          </div>
        </div>
        <div className="topbar-actions">
          <button type="button" className="btn" onClick={onSignOut}>
            <LogOut size={16} /> {store.mode === "server" ? "Sign out" : "Switch User"}
          </button>
          <button type="button" className="btn" onClick={() => setBlur((v) => !v)}>
            {blur ? <EyeOff size={16} /> : <Eye size={16} />}
            {blur ? "Photos Blurred" : "Photos Visible"}
          </button>
          <button type="button" className="btn" onClick={() => setSettings(true)} disabled={!data}>
            <Gear size={16} /> Settings
          </button>
        </div>
      </header>

      {error && (
        <div className="warn-banner" role="alert">
          {error}{" "}
          <button type="button" className="btn" onClick={() => actions.report("")}>Dismiss</button>
        </div>
      )}

      <nav className="nav-tabs" aria-label="Primary navigation">
        {SECTIONS.map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            className={`tab-btn ${section === id ? "active" : ""}`}
            aria-current={section === id ? "page" : undefined}
            onClick={() => setSection(id)}
          >
            <Icon size={16} />
            {label}
          </button>
        ))}
      </nav>

      <main>
        {props ? (
          <Suspense fallback={<div className="card empty-state">Loading…</div>}>
            <View {...props} />
          </Suspense>
        ) : (
          <div className="card empty-state">
            <p>Loading your data…</p>
            <button type="button" className="btn" onClick={actions.reload}>Try again</button>
          </div>
        )}
      </main>
      {settings && props && (
        <Settings {...props} onClose={() => setSettings(false)} onDeleted={onSignOut} />
      )}
    </div>
  );
}

export default function App() {
  const [users, setUsers] = useState<LocalUser[]>([]);
  const [store, setStore] = useState<Store | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      let list: LocalUser[];
      try {
        list = await ensureSeedUsers();
      } catch {
        list = loadUsers();
        setError("Demo data could not be saved. Browser storage may be full or blocked.");
      }
      const active = list.find((u) => u.id === loadActiveUserId());
      const account = active ? null : await restoreSession();
      if (cancelled) return;
      setUsers(list);
      if (active) setStore(createLocalStore(active));
      else if (account) setStore(createServerStore(account));
      setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const openLocal = (user: LocalUser) => {
    saveActiveUserId(user.id);
    setStore(createLocalStore(user));
  };

  const leave = async () => {
    if (store?.mode === "server") await signOut();
    saveActiveUserId(null);
    setUsers(loadUsers());
    setStore(null);
  };

  if (!ready) {
    return (
      <div className="app-shell">
        <div className="card empty-state">Loading…</div>
      </div>
    );
  }
  if (store) return <Workspace key={store.userId} store={store} onSignOut={leave} />;

  return (
    <Auth
      users={users}
      error={error}
      onAccount={(account) => setStore(createServerStore(account))}
      onLocal={openLocal}
      onCreateLocal={(name) => {
        const user = {
          id: `u_${crypto.randomUUID().slice(0, 8)}`,
          name,
          subtitle: "Local profile · Metric (kg, cm)",
        };
        try {
          saveUsers([...users, user]);
        } catch {
          setError("The profile could not be saved. Browser storage may be full or blocked.");
          return;
        }
        setUsers([...users, user]);
        openLocal(user);
      }}
    />
  );
}
