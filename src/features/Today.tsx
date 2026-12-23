import { HABIT_OPTIONS, MICRO_MENU, computeStreak, daysUntilCheckIn } from "../core/habits";
import { buildMilestones, computeEMA } from "../core/metrics";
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

  return (
    <div className="stack">
      <div className="notice">
        {store.mode === "server"
          ? "Your data is stored by the server on this computer and is not sent anywhere else."
          : "Demo / browser mode: everything stays in this browser."}
      </div>
      <button type="button" className="btn btn-primary" onClick={() => go(cta.to)}>
        {cta.label}
      </button>

      <div className="card">
        <h2>Non-Zero Day Check-in</h2>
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
              {done.includes(h) ? "✓ " : ""}
              {h}
            </button>
          ))}
        </div>
        {preferences.streaksEnabled && (
          <p className="kpi-sub">
            Current streak: {computeStreak(habits, today)} day(s). One missed day a week is forgiven.
          </p>
        )}
        <details>
          <summary>Low on energy? Pick a tiny workout</summary>
          <ul>
            {MICRO_MENU.map((m) => (
              <li key={m.minutes}>{m.label}</li>
            ))}
          </ul>
          <p className="kpi-sub">No equipment needed. Stop if anything hurts.</p>
        </details>
        <div className="chips" style={{ marginTop: 10 }} aria-label="Last 7 days">
          {Array.from({ length: 7 }, (_, i) => {
            const d = new Date(`${today}T12:00:00`);
            d.setDate(d.getDate() - (6 - i));
            const iso = todayLocalISO(d);
            const active = (habits[iso] ?? []).length > 0;
            return (
              <span
                key={iso}
                className={`badge ${active ? "badge-accent" : ""}`}
                title={`${iso}: ${active ? "checked in" : "no check-in"}`}
              >
                {iso.slice(5)} {active ? "✓" : "·"}
              </span>
            );
          })}
        </div>
      </div>

      {!preferences.hideBmiWeight && (
        <div className="grid-2">
          <div className="card">
            <div className="kpi-label">Trend weight</div>
            <div className="kpi-value">{latest ? `${latest.ema.toFixed(1)} kg` : "—"}</div>
            <div className="kpi-sub">
              {change === null
                ? latest
                  ? "Log a few more days to see a direction."
                  : "Log your first weight to start a trend."
                : Math.abs(change) < 0.3
                  ? "Holding steady over the last 4 weeks."
                  : `${change < 0 ? "Down" : "Up"} ${Math.abs(change).toFixed(1)} kg over the last 4 weeks.`}
            </div>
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
                <progress id="milestone" max={1} value={progress} />
                {preferences.rewardLabel && <div className="kpi-sub">Reward: {preferences.rewardLabel}</div>}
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
        <h2>Guidance (South Asian / Beginner)</h2>
        <p className="kpi-sub">
          Daily walking is the highest-adherence lever at 100 kg+. Aim for 1.2–1.5 g/kg protein with
          hydration and fiber. High-sodium meals and short sleep can cause temporary 24-hour face
          puffiness or bloating — trust your 7-day trend over a single day.
        </p>
      </div>
      <p className="kpi-sub">
        {due <= 0 ? "A photo check-in is due when you feel like it." : `Next photo check-in in ${due} day(s).`}
      </p>
    </div>
  );
}
