import { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import type { BodyEntry } from "../core/metrics";
import { todayLocalISO } from "../core/date";
import type { ViewProps } from "../app/types";
import { Chips } from "./Chips";

const MEASURES = [
  ["waistCm", "Waist (cm)"],
  ["neckCm", "Neck (cm)"],
  ["hipCm", "Hip (cm)"],
  ["chestCm", "Chest (cm)"],
  ["bicepLeftCm", "Bicep L (cm)"],
  ["bicepRightCm", "Bicep R (cm)"],
] as const;

const blank = () => ({ date: todayLocalISO(), weightKg: "", notes: "" }) as Record<string, string>;

export function Log({ store, data, actions }: ViewProps) {
  const [form, setForm] = useState(blank);
  const [tags, setTags] = useState<string[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const sorted = [...data.bodyEntries].sort((a, b) => b.date.localeCompare(a.date));
  const hideWeight = data.preferences.hideBmiWeight;

  const reset = () => {
    setForm(blank());
    setTags([]);
    setEditing(null);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const weightKg = parseFloat(form.weightKg);
    if (!(weightKg > 0)) return;
    const entry: BodyEntry = {
      id: editing ?? crypto.randomUUID(),
      date: form.date,
      weightKg,
      notes: form.notes?.trim() || undefined,
      tags: tags.length ? tags : undefined,
    };
    for (const [key] of MEASURES) if (form[key]) entry[key] = parseFloat(form[key]);
    const ok = await actions.run(
      () => (editing ? store.updateBody(entry) : store.createBody(entry)),
      (d) => ({
        bodyEntries: editing
          ? d.bodyEntries.map((x) => (x.id === entry.id ? entry : x))
          : [...d.bodyEntries, entry],
      })
    );
    if (ok) reset();
  };

  const edit = (entry: BodyEntry) => {
    setEditing(entry.id);
    setTags(entry.tags ?? []);
    setForm(
      Object.fromEntries(
        Object.entries(entry)
          .filter(([k]) => k !== "tags" && k !== "id")
          .map(([k, v]) => [k, String(v ?? "")])
      )
    );
  };

  const remove = (entry: BodyEntry) => {
    if (!window.confirm(`Delete the body entry from ${entry.date}? This cannot be undone.`)) return;
    if (editing === entry.id) reset();
    actions.run(
      () => store.deleteBody(entry.id),
      (d) => ({ bodyEntries: d.bodyEntries.filter((x) => x.id !== entry.id) })
    );
  };

  const input = (key: string, label: string, props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <div className="field" key={key}>
      <label htmlFor={`body-${key}`}>{label}</label>
      <input
        id={`body-${key}`}
        value={form[key] ?? ""}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
        {...props}
      />
    </div>
  );

  return (
    <div className="grid-2">
      <form className="card" onSubmit={submit}>
        <h2>{editing ? "Edit Body Check-in" : "Add Body Check-in"}</h2>
        <div className="form-grid">
          {input("date", "Date", { type: "date", required: true })}
          {input("weightKg", "Weight (kg) *", {
            type: "number", step: "0.1", min: "1", required: true, placeholder: "76.5",
          })}
          {MEASURES.filter(([k]) => k !== "hipCm" || data.profile.sex === "female").map(([k, label]) =>
            input(k, label, { type: "number", step: "0.1", min: "0" })
          )}
        </div>
        <div style={{ marginTop: 12 }}>
          <Chips value={tags} onChange={setTags} />
        </div>
        <div style={{ marginTop: 12 }}>{input("notes", "Notes", { type: "text" })}</div>
        <div className="chips" style={{ marginTop: 14 }}>
          <button className="btn btn-primary" type="submit">
            {editing ? "Save changes" : "Save Check-in"}
          </button>
          {editing && (
            <button type="button" className="btn" onClick={reset}>
              Cancel
            </button>
          )}
        </div>
      </form>

      <div className="card">
        <h2>History ({sorted.length})</h2>
        {sorted.length === 0 ? (
          <div className="empty-state">No entries yet. Your first one takes about ten seconds.</div>
        ) : (
          <ul className="entry-list">
            {sorted.map((entry) => (
              <li key={entry.id}>
                <div>
                  <strong>{entry.date}</strong>
                  {!hideWeight && <> · <span>{entry.weightKg.toFixed(1)} kg</span></>}
                  <div className="kpi-sub">
                    {[entry.waistCm && `waist ${entry.waistCm} cm`, ...(entry.tags ?? []), entry.notes]
                      .filter(Boolean)
                      .join(" · ")}
                  </div>
                </div>
                <div className="chips">
                  <button type="button" className="btn" aria-label={`Edit entry ${entry.date}`} onClick={() => edit(entry)}>
                    <Pencil size={14} />
                  </button>
                  <button type="button" className="btn btn-danger" aria-label="Delete entry" onClick={() => remove(entry)}>
                    <Trash2 size={14} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
