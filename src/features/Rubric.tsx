import { ZONE_META, computeCompositeScore, getFaceEnergyLabel, type ZoneId } from "../core/metrics";

export function RubricSliders({
  zone,
  scores,
  onChange,
  idPrefix = "score",
}: {
  zone: ZoneId;
  scores: Record<string, number>;
  onChange: (scores: Record<string, number>) => void;
  idPrefix?: string;
}) {
  const composite = computeCompositeScore(zone, scores);
  return (
    <div>
      <div className="kpi-label">
        Guided rubric — composite:{" "}
        <strong>{composite === null ? "Not rated (set every slider)" : `${composite} / 100`}</strong>
      </div>
      {ZONE_META[zone].fields.map((f) => {
        const value = scores[f.key];
        const rated = value !== undefined;
        const rate = (v: number) => onChange({ ...scores, [f.key]: v });
        return (
          <div className="field" key={f.key} style={{ marginTop: 8 }}>
            <label htmlFor={`${idPrefix}-${f.key}`}>
              {f.label}: <strong>{rated ? `${value} / 10` : "Not rated"}</strong>{" "}
              {f.invert && <span className="badge badge-warn">lower = better</span>}
              {f.key === "energy" && rated && (
                <span className={`badge ${getFaceEnergyLabel(value).badgeClass}`}>
                  {getFaceEnergyLabel(value).label}
                </span>
              )}
            </label>
            <input
              id={`${idPrefix}-${f.key}`}
              type="range"
              min={0}
              max={10}
              step={0.5}
              value={value ?? 5}
              onChange={(e) => rate(parseFloat(e.target.value))}
            />
            <span className="kpi-sub">{f.hint}</span>
            <button
              type="button"
              className="btn"
              style={{ alignSelf: "flex-start" }}
              aria-label={rated ? `Clear ${f.label} rating` : `Rate ${f.label} as 5`}
              onClick={() => {
                if (!rated) return rate(5);
                const { [f.key]: _cleared, ...rest } = scores;
                onChange(rest);
              }}
            >
              {rated ? "Clear" : "Rate as 5"}
            </button>
          </div>
        );
      })}
    </div>
  );
}
