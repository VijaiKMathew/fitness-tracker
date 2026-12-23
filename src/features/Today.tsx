import { useState } from "react";
import { HABIT_OPTIONS, MICRO_MENU, computeStreak, daysUntilCheckIn } from "../core/habits";
import { buildMilestones, computeEMA, type BodyEntry } from "../core/metrics";
import { todayLocalISO } from "../core/date";
import type { ViewProps } from "../app/types";

export function Today({ store, data, actions, go }: ViewProps) {
  const { habits, bodyEntries, photoEntries, preferences, profile } = data;
  const today = todayLocalISO();
  const done = habits[today] ?? [];
  const series = computeEMA(bodyEntries);
  const latest = series[series.length - 1];
  const monthAgo = latest
    ? series.find((e) => Date.parse(latest.date) - Date.parse(e.date) <= 28 * 86_400_000)
    : undefined;
  const change = latest && monthAgo && monthAgo !== latest ? latest.ema - monthAgo.ema : null;

  const milestones =
    series.length && profile.targetWeightKg
      ? buildMilestones(series[0].weightKg, profile.targetWeightKg, latest.ema)
      : [];
  const next = milestones.find((m) => !m.reached);
  const reached = milestones.filter((m) => m.reached).length;
  const stepFrom = reached ? milestones[reached - 1].targetKg : series[0]?.weightKg;
  const progress =
    next && latest && stepFrom !== next.targetKg
      ? Math.min(1, Math.max(0, (stepFrom - latest.ema) / (stepFrom - next.targetKg)))
      : next
        ? 0
        : 1;

  const toggle = (habit: string) => {
    let items: string[] = [];
    actions.run(
      async () => {
        const current = (await store.load()).habits[today] ?? [];
        items = current.includes(habit) ? current.filter((h) => h !== habit) : [...current, habit];
        await store.setHabits(today, items);
      },
      (d) => ({ habits: { ...d.habits, [today]: items } })
    );
  };

  const due = daysUntilCheckIn(photoEntries, preferences.checkInCadenceDays, today);
  const cta = !bodyEntries.some((e) => e.date === today)
    ? { label: "Log today's weight", to: "log" as const }
    : due <= 0
      ? { label: "Take your check-in photo", to: "capture" as const }
      : { label: "Compare your progress", to: "compare" as const };

  const [quickWeight, setQuickWeight] = useState<string>(() =>
    latest ? latest.weightKg.toFixed(1) : "100.0"
  );
  const [quickStatus, setQuickStatus] = useState("");

  const bumpWeight = (delta: number) => {
    const base = parseFloat(quickWeight) || latest?.weightKg || 100;
    setQuickWeight(Math.max(20, Math.round((base + delta) * 10) / 10).toFixed(1));
    setQuickStatus("");
  };

  const saveQuickWeight = async (e: React.FormEvent) => {
    e.preventDefault();
    const weightKg = parseFloat(quickWeight);
    if (!(weightKg > 0)) return;
    const entry: BodyEntry = { id: crypto.randomUUID(), date: today, weightKg };
    const ok = await actions.run(
      () => store.createBody(entry),
      (d) => ({ bodyEntries: [...d.bodyEntries, entry] })
    );
    if (ok) setQuickStatus(`Saved ${weightKg.toFixed(1)} kg`);
  };

  const dateHeading = new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date(`${today}T12:00:00`));

  return (
    <div className="stack">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", flexWrap: "wrap", gap: 8 }}>
        <h2 style={{ margin: 0, fontSize: "1.6rem" }}>{dateHeading}</h2>
        <span className="kpi-sub">
          {store.mode === "server" ? "Stored locally on this computer" : "Browser demo mode"}
        </span>
      </div>

      {!preferences.hideBmiWeight && (
        <div className="grid-2">
          <div className="card">
            <div className="kpi-label">Trend weight (7-day EMA)</div>
            <div className="kpi-value">{latest ? `${latest.ema.toFixed(1)} kg` : "—"}</div>
            <div className="kpi-sub" style={{ marginBottom: 12 }}>
              {change === null
                ? latest
                  ? "Log a few more days to see a direction."
                  : "Log your first weight to start a trend."
                : Math.abs(change) < 0.3
                  ? "Holding steady over the last 4 weeks."
                  : `${change < 0 ? "Down" : "Up"} ${Math.abs(change).toFixed(1)} kg over the last 4 weeks.`}
            </div>
            <form onSubmit={saveQuickWeight} className="stepper-row">
              <button type="button" className="btn" aria-label="Decrease weight by 0.1 kg" onClick={() => bumpWeight(-0.1)}>−0.1</button>
              <input
                type="number"
                step="0.1"
                min="20"
                aria-label="Quick weigh-in (kg)"
                value={quickWeight}
                onChange={(e) => { setQuickWeight(e.target.value); setQuickStatus(""); }}
                style={{ width: 92, minHeight: 44, padding: "8px 10px", border: "1px solid var(--border-strong)", borderRadius: "var(--r-sm)", font: "inherit", fontVariantNumeric: "tabular-nums" }}
              />
              <button type="button" className="btn" aria-label="Increase weight by 0.1 kg" onClick={() => bumpWeight(0.1)}>+0.1</button>
              <button type="submit" className="btn btn-primary">Log weight</button>
            </form>
            {quickStatus && <div role="status" className="kpi-sub" style={{ marginTop: 6 }}>{quickStatus}</div>}
          </div>
          <div className="card">
            <h2>Mini-Milestone</h2>
            {milestones.length === 0 ? (
              <p className="kpi-sub">Set a target weight in Settings to get small checkpoints.</p>
            ) : next ? (
              <>
                <label className="kpi-sub" htmlFor="milestone">
                  Next: {next.targetKg} kg · {reached} of {milestones.length} reached
                </label>
                <progress id="milestone" max={1} value={progress} style={{ marginTop: 8 }} />
                {preferences.rewardLabel && <div className="kpi-sub" style={{ marginTop: 6 }}>Reward: {preferences.rewardLabel}</div>}
                <details style={{ marginTop: 8 }}>
                  <summary>Milestone roadmap</summary>
                  <div className="chips" style={{ marginTop: 6 }}>
                    {milestones.map((m) => (
                      <span key={m.index} className={`badge ${m.reached ? "badge-accent" : ""}`}>
                        #{m.index}: {m.targetKg} kg
                      </span>
                    ))}
                  </div>
                </details>
              </>
            ) : (
              <p>Target reached. Well done.</p>
            )}
          </div>
        </div>
      )}

      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
          <h2 style={{ margin: 0 }}>Non-Zero Day Check-in</h2>
          <button type="button" className="btn" onClick={() => go(cta.to)}>
            {cta.label}
          </button>
        </div>
        <p className="kpi-sub">Any tiny win counts. Rest days are valid.</p>
        <div className="chips">
          {HABIT_OPTIONS.map((h) => (
            <button
              key={h}
              type="button"
              className={`tab-btn ${done.includes(h) ? "active" : ""}`}
              aria-pressed={done.includes(h)}
              onClick={() => toggle(h)}
            >
              {h}
            </button>
          ))}
        </div>
        {preferences.streaksEnabled && (
          <p className="kpi-sub">
            Current streak: {computeStreak(habits, today)} {computeStreak(habits, today) === 1 ? "day" : "days"}. One missed day a week is forgiven.
          </p>
        )}
        <div className="dot-strip" aria-label="Last 7 days">
          {Array.from({ length: 7 }, (_, i) => {
            const d = new Date(`${today}T12:00:00`);
            d.setDate(d.getDate() - (6 - i));
            const iso = todayLocalISO(d);
            const active = (habits[iso] ?? []).length > 0;
            const dayLetter = new Intl.DateTimeFormat(undefined, { weekday: "narrow" }).format(d);
            return (
              <div key={iso} className="day-dot" title={`${iso}: ${active ? "checked in" : "no check-in"}`}>
                <span className={`day-dot-box ${active ? "done" : ""}`} aria-hidden="true" />
                <span>{dayLetter}</span>
              </div>
            );
          })}
        </div>
        <details style={{ marginTop: 8 }}>
          <summary>Low on energy? Pick a tiny workout</summary>
          <ul>
            {MICRO_MENU.map((m) => (
              <li key={m.minutes}>{m.label}</li>
            ))}
          </ul>
          <p className="kpi-sub">No equipment needed. Stop if anything hurts.</p>
        </details>
      </div>

      <div className="card">
        <h2>This week&apos;s note</h2>
        <p className="kpi-sub" style={{ maxWidth: "70ch" }}>
          Daily walking is the highest-adherence lever at 100 kg+. Aim for 1.2–1.5 g/kg protein with
          hydration and fiber. High-sodium meals and short sleep can cause temporary 24-hour face
          puffiness or bloating — trust your 7-day trend over a single day.
        </p>
      </div>
      <p className="kpi-sub">
        {due <= 0
          ? "A photo check-in is due when you feel like it."
          : `Next photo check-in in ${due} ${due === 1 ? "day" : "days"}.`}
      </p>
    </div>
  );
}
