import { useEffect, useRef, useState } from "react";
import { MAX_BACKUP_BYTES, buildExportBundle, parseBackup, type Backup } from "../core/backup";
import type { Preferences } from "../core/habits";
import type { Population, Profile, Sex } from "../core/metrics";
import { todayLocalISO } from "../core/date";
import type { ViewProps } from "../app/types";
import { changePassword, deleteAccount, importBackup } from "../storage/http";
import { listOwnProfiles, createLocalStore, removeLocalProfile, type LocalUser } from "../storage/local";
import type { Store, UserData } from "../storage/types";

async function collect(store: Store, data: UserData) {
  const images: Record<string, string> = {};
  for (const p of data.photoEntries) {
    const url = await store.imageData(p.id);
    if (url) images[p.id] = url;
  }
  return { ...data, images } satisfies Backup;
}

function ProfileForm({ store, data, actions }: ViewProps) {
  const [profile, setProfile] = useState<Profile>(data.profile);
  const [prefs, setPrefs] = useState<Preferences>(data.preferences);
  const [status, setStatus] = useState("");
  const number = (v: string) => (v === "" ? undefined : Number(v));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const a = await actions.run(() => store.saveProfile(profile), () => ({ profile }));
    const b = await actions.run(() => store.savePreferences(prefs), () => ({ preferences: prefs }));
    setStatus(a && b ? "Saved." : "Not saved. Check the values and try again.");
  };

  const field = (id: string, label: string, value: number | string | undefined, onChange: (v: string) => void, type = "number") => (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input id={id} type={type} step="any" min={0} value={value ?? ""} onChange={(e) => { setStatus(""); onChange(e.target.value); }} />
    </div>
  );
  const toggle = (key: "photoOnlyMode" | "hideBmiWeight" | "streaksEnabled" | "discreetMode", label: string) => (
    <label className="check">
      <input type="checkbox" checked={prefs[key]} onChange={(e) => { setStatus(""); setPrefs({ ...prefs, [key]: e.target.checked }); }} />
      {label}
    </label>
  );

  return (
    <form onSubmit={save}>
      <h3>Profile</h3>
      <div className="form-grid">
        {field("heightCm", "Height (cm)", profile.heightCm, (v) => setProfile({ ...profile, heightCm: number(v) ?? 0 }))}
        {field("age", "Age (years)", profile.age, (v) => setProfile({ ...profile, age: number(v) }))}
        {field("targetWeight", "Target weight (kg)", profile.targetWeightKg, (v) => setProfile({ ...profile, targetWeightKg: number(v) }))}
        <div className="field">
          <label htmlFor="sex">Navy body fat formula</label>
          <select id="sex" value={profile.sex} onChange={(e) => setProfile({ ...profile, sex: e.target.value as Sex })}>
            <option value="male">Male (waist + neck)</option>
            <option value="female">Female (waist + hip + neck)</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="population">BMI / waist cutoffs</label>
          <select id="population" value={profile.population ?? "south_asian"} onChange={(e) => setProfile({ ...profile, population: e.target.value as Population })}>
            <option value="south_asian">South Asian / Indian</option>
            <option value="global">Global (WHO)</option>
          </select>
        </div>
        {field("cadence", "Photo check-in every (days)", prefs.checkInCadenceDays, (v) => setPrefs({ ...prefs, checkInCadenceDays: number(v) ?? 14 }))}
        {field("reward", "Milestone reward (non-food)", prefs.rewardLabel, (v) => setPrefs({ ...prefs, rewardLabel: v || undefined }), "text")}
      </div>
      <h3>Calm mode</h3>
      {toggle("photoOnlyMode", "Photo-only mode: hide photo scores")}
      {toggle("hideBmiWeight", "Hide weight and BMI")}
      {toggle("streaksEnabled", "Show a streak (off by default)")}
      {toggle("discreetMode", "Discreet mode: neutral title and label")}
      <button type="submit" className="btn btn-primary">Save settings</button>
      <span role="status" className="kpi-sub"> {status}</span>
    </form>
  );
}

function BrowserImport({ actions }: ViewProps) {
  const [profiles, setProfiles] = useState<LocalUser[]>(listOwnProfiles);
  const [chosen, setChosen] = useState(profiles[0]?.id ?? "");
  const [status, setStatus] = useState("");
  const [verified, setVerified] = useState("");

  if (!profiles.length) {
    return (
      <p className="kpi-sub">
        No profiles of your own in this browser address. Browser data belongs to one exact address, so
        data saved at localhost is not visible at 127.0.0.1. You can also import a backup file above.
      </p>
    );
  }

  const run = async () => {
    const user = profiles.find((p) => p.id === chosen)!;
    setStatus("Importing…");
    setVerified("");
    try {
      const local = createLocalStore(user);
      const backup = await collect(local, await local.load());
      const result = await importBackup(backup, "merge");
      await actions.reload();
      const { skipped } = result;
      setStatus(
        `Added ${result.added.body} body entries and ${result.added.photos} photos. ` +
          `This profile has ${backup.bodyEntries.length} and ${backup.photoEntries.length}.` +
          (skipped.length
            ? ` Not imported: ${skipped.map((s) => `photo from ${s.date} (${s.reason})`).join("; ")}.`
            : " Everything is in your account. The browser copy is still here.")
      );
      if (!skipped.length) setVerified(user.id);
    } catch (error) {
      setStatus((error as Error).message);
    }
  };

  const removeCopy = async () => {
    if (!window.confirm("Delete the browser copy of this profile? Your account keeps its data.")) return;
    await removeLocalProfile(verified);
    const rest = listOwnProfiles();
    setProfiles(rest);
    setChosen(rest[0]?.id ?? "");
    setVerified("");
    setStatus("Browser copy deleted.");
  };

  return (
    <>
      <div className="field">
        <label htmlFor="import-profile">Browser profile to copy into this account</label>
        <select id="import-profile" value={chosen} onChange={(e) => { setChosen(e.target.value); setVerified(""); setStatus(""); }}>
          {profiles.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
      </div>
      <div className="chips">
        <button type="button" className="btn" onClick={run}>Import into account</button>
        {verified && verified === chosen && (
          <button type="button" className="btn btn-danger" onClick={removeCopy}>Delete browser copy</button>
        )}
      </div>
      <p role="status" className="kpi-sub">{status}</p>
    </>
  );
}

export function Settings({ onClose, onDeleted, ...props }: ViewProps & { onClose: () => void; onDeleted: () => void }) {
  const { store, data, actions } = props;
  const dialog = useRef<HTMLDialogElement>(null);
  const [password, setPassword] = useState("");
  const [currentPwd, setCurrentPwd] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [pwdStatus, setPwdStatus] = useState("");
  // Remount the form after an import so it shows the new values.
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  const exportData = async () => {
    try {
      const bundle = await collect(store, data);
      const blob = new Blob([JSON.stringify(buildExportBundle(bundle))], { type: "application/json" });
      const missing = data.photoEntries.length - Object.keys(bundle.images).length;
      if (missing > 0) alert(`${missing} photo(s) have no stored image and are exported without one.`);
      if (blob.size > MAX_BACKUP_BYTES) alert("This backup is over 200 MB, so this app will not be able to import it.");
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `physiquelog-backup-${todayLocalISO()}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      actions.report("Export failed: your data could not be read.");
    }
  };

  const importData = async (file?: File) => {
    if (!file) return;
    if (file.size > MAX_BACKUP_BYTES) return alert("Backup must be 200 MB or smaller.");
    let backup: Backup;
    try {
      backup = parseBackup(await file.text());
    } catch (error) {
      return alert((error as Error).message);
    }
    const summary =
      `Replace this profile's data with the backup?\n\n` +
      `Backup: ${backup.bodyEntries.length} body entries, ${backup.photoEntries.length} photos.\n` +
      `Current: ${data.bodyEntries.length} body entries, ${data.photoEntries.length} photos will be removed.` +
      (backup.habits ? "\nHabit check-ins will be replaced too." : "");
    if (!window.confirm(summary)) return;
    try {
      const { skipped } = await store.replaceAll(backup);
      await actions.reload();
      setRevision((r) => r + 1);
      if (skipped.length) alert(`${skipped.length} photo(s) in the file had no usable image.`);
    } catch (error) {
      actions.report(`Import failed and your data was left as it was. ${(error as Error).message}`);
      onClose();
    }
  };

  const updatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdStatus("Updating…");
    try {
      await changePassword(currentPwd, newPwd);
      setCurrentPwd("");
      setNewPwd("");
      setPwdStatus("Password updated.");
    } catch (error) {
      setPwdStatus((error as Error).message);
    }
  };

  const destroy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!window.confirm("Permanently delete your account, entries and photos? This cannot be undone.")) return;
    try {
      await deleteAccount(password);
      onDeleted();
    } catch (error) {
      alert((error as Error).message);
    }
  };

  return (
    <dialog ref={dialog} className="drawer" onClose={onClose} aria-labelledby="settings-title">
      <div className="drawer-head">
        <h2 id="settings-title">Settings</h2>
        <button type="button" className="btn" onClick={() => dialog.current?.close()}>Close</button>
      </div>
      <ProfileForm key={revision} {...props} />

      <h3>Backup</h3>
      <p className="kpi-sub">The backup file contains your body photos. Keep it private.</p>
      <div className="chips">
        <button type="button" className="btn" onClick={exportData}>Export JSON</button>
      </div>
      <div className="field">
        <label htmlFor="import-file">Import a backup file (replaces this profile)</label>
        <input
          id="import-file"
          type="file"
          accept="application/json"
          onChange={(e) => {
            importData(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </div>

      {store.mode === "server" && (
        <>
          <h3>Copy data from this browser</h3>
          <BrowserImport {...props} />
          <h3>Change password</h3>
          <form onSubmit={updatePassword} className="form-grid">
            <div className="field">
              <label htmlFor="current-password">Current password</label>
              <input id="current-password" type="password" autoComplete="current-password" required value={currentPwd} onChange={(e) => setCurrentPwd(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="new-password">New password (min 8 chars)</label>
              <input id="new-password" type="password" autoComplete="new-password" minLength={8} required value={newPwd} onChange={(e) => setNewPwd(e.target.value)} />
            </div>
            <button type="submit" className="btn">Update password</button>
          </form>
          {pwdStatus && <p role="status" className="kpi-sub">{pwdStatus}</p>}
          <h3>Delete account</h3>
          <form onSubmit={destroy} className="form-grid">
            <div className="field">
              <label htmlFor="delete-password">Password</label>
              <input id="delete-password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            <button type="submit" className="btn btn-danger">Delete my account</button>
          </form>
        </>
      )}
    </dialog>
  );
}
