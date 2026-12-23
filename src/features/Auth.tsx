import { useState } from "react";
import { Activity, UserPlus } from "lucide-react";
import { authenticate, type Account } from "../storage/http";
import type { LocalUser } from "../storage/local";

export function Auth({
  users,
  error,
  onAccount,
  onLocal,
  onCreateLocal,
}: {
  users: LocalUser[];
  error: string;
  onAccount: (account: Account) => void;
  onLocal: (user: LocalUser) => void;
  onCreateLocal: (name: string) => void;
}) {
  const [kind, setKind] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setStatus("");
    try {
      onAccount(await authenticate(kind, email, password));
    } catch (err) {
      setStatus((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <main className="app-shell" style={{ maxWidth: 680 }}>
      <div className="topbar">
        <div className="brand">
          <Activity size={24} color="#1f5f4a" />
          <div>
            <h1>PhysiqueLog</h1>
            <div className="brand-sub">Private progress tracking on your own computer</div>
          </div>
        </div>
      </div>
      {error && <div className="warn-banner" role="alert">{error}</div>}

      <form className="card" onSubmit={submit} style={{ marginBottom: 16 }}>
        <h2>{kind === "login" ? "Sign in" : "Create an account"}</h2>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="email">Email</label>
            <input id="email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="password">Password (8 characters or more)</label>
            <input id="password" type="password" minLength={8} required value={password}
              autoComplete={kind === "login" ? "current-password" : "new-password"}
              onChange={(e) => setPassword(e.target.value)} />
          </div>
        </div>
        <div className="chips" style={{ marginTop: 12 }}>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {kind === "login" ? "Sign in" : "Create account"}
          </button>
          <button type="button" className="btn" onClick={() => { setKind(kind === "login" ? "register" : "login"); setStatus(""); }}>
            {kind === "login" ? "New here? Create an account" : "I already have an account"}
          </button>
        </div>
        <div role="alert" className="kpi-sub">{status}</div>
      </form>

      <div className="card" style={{ marginBottom: 16 }}>
        <h2>Or try it in this browser only</h2>
        <p className="kpi-sub">Demo profiles with made-up data. No password, nothing leaves the browser.</p>
        <div className="grid-2">
          {users.map((u) => (
            <button key={u.id} type="button" className="card" style={{ textAlign: "left", cursor: "pointer" }} onClick={() => onLocal(u)}>
              <div style={{ fontWeight: 600 }}>{u.name}</div>
              <div className="kpi-sub">{u.subtitle}</div>
            </button>
          ))}
        </div>
      </div>

      <form className="card" onSubmit={(e) => { e.preventDefault(); if (name.trim()) onCreateLocal(name.trim()); }}>
        <h3>New browser-only profile</h3>
        <div className="form-grid" style={{ alignItems: "end" }}>
          <div className="field">
            <label htmlFor="newUser">Display Name</label>
            <input id="newUser" type="text" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <button className="btn" type="submit">
            <UserPlus size={16} /> Create &amp; Sign In
          </button>
        </div>
      </form>
    </main>
  );
}
