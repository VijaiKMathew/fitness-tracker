import { CartesianGrid, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { officialOnly } from "../core/habits";
import {
  ZONE_META,
  computeBMI,
  computeEMA,
  computeNavyBodyFat,
  computeWHtR,
  detectRecomposition,
  getBMIStatus,
  getFaceEnergyLabel,
  getWaistStatus,
  getWhTRStatus,
  type ZoneId,
} from "../core/metrics";
import type { ViewProps } from "../app/types";
import { ZONES } from "./Vault";

export default function Trends({ data }: ViewProps) {
  const { profile, bodyEntries, photoEntries, preferences } = data;
  const emaSeries = computeEMA(bodyEntries, 7);
  const latestEma = emaSeries[emaSeries.length - 1];
  const latestBody = [...bodyEntries].sort((a, b) => b.date.localeCompare(a.date))[0];
  const latestBMI = latestBody ? computeBMI(latestBody.weightKg, profile.heightCm) : null;
  const latestWHtR = latestBody ? computeWHtR(latestBody.waistCm, profile.heightCm) : null;
  const latestNavyBF = latestBody
    ? computeNavyBodyFat({
        sex: profile.sex,
        heightCm: profile.heightCm,
        waistCm: latestBody.waistCm,
        neckCm: latestBody.neckCm,
        hipCm: latestBody.hipCm,
      })
    : null;
  const zonePhotos = (zone: ZoneId) =>
    photoEntries.filter((p) => p.zone === zone).sort((a, b) => a.date.localeCompare(b.date));
  const recomposition = detectRecomposition(bodyEntries, officialOnly(photoEntries));

  return (
    <div className="stack">
      {recomposition && !preferences.hideBmiWeight && <div className="notice">{recomposition}</div>}
      {!preferences.hideBmiWeight && (
        <>
          <section className="grid-4">
            <div className="card">
              <div className="kpi-label">Latest Weight</div>
              <div className="kpi-value">
                {latestBody ? `${latestBody.weightKg.toFixed(1)} kg` : "—"}
              </div>
              <div className="kpi-sub">
                7-day EMA: {latestEma ? `${latestEma.ema.toFixed(1)} kg` : "—"}
              </div>
            </div>
            <div className="card">
              <div className="kpi-label">BMI</div>
              <div className="kpi-value">{latestBMI ?? "—"}</div>
              <div className="kpi-sub">
                {getBMIStatus(latestBMI, profile.population ?? "south_asian")} ·{" "}
                {profile.heightCm} cm
              </div>
            </div>
            <div className="card">
              <div className="kpi-label">WHtR (Visceral Proxy)</div>
              <div className="kpi-value">{latestWHtR ?? "—"}</div>
              <div className="kpi-sub">
                {getWhTRStatus(latestWHtR)} ·{" "}
                {getWaistStatus(
                  latestBody?.waistCm,
                  profile.sex,
                  profile.population ?? "south_asian"
                )}
              </div>
            </div>
            <div className="card">
              <div className="kpi-label">U.S. Navy Body Fat %</div>
              <div className="kpi-value">
                {latestNavyBF !== null ? `${latestNavyBF}%` : "—"}
              </div>
              <div className="kpi-sub">Needs waist &amp; neck cm</div>
            </div>
          </section>

            <div className="card">
              <h2>Weight vs 7-Day EMA</h2>
              {emaSeries.length === 0 ? (
                <div className="empty-state">
                  Log your first weight in the Log tab to see your trend.
                </div>
              ) : (
                <div style={{ width: "100%", height: 280 }}>
                  <ResponsiveContainer>
                    <LineChart data={emaSeries}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2dfd7" />
                      <XAxis dataKey="date" fontSize={12} />
                      <YAxis domain={["auto", "auto"]} fontSize={12} />
                      <Tooltip />
                      <Legend />
                      {profile.targetWeightKg && (
                        <ReferenceLine
                          y={profile.targetWeightKg}
                          stroke="#1f5f4a"
                          strokeDasharray="6 4"
                          label={{ value: `Target ${profile.targetWeightKg} kg`, position: "insideTopRight", fill: "#1f5f4a", fontSize: 12 }}
                        />
                      )}
                      <Line
                        type="monotone"
                        dataKey="weightKg"
                        name="Raw (kg)"
                        stroke="#6b6760"
                        dot={{ r: 3 }}
                        isAnimationActive={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="ema"
                        name="7d EMA (kg)"
                        stroke="#1f5f4a"
                        strokeWidth={2.5}
                        dot={false}
                        isAnimationActive={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

        </>
      )}
      <p className="kpi-sub">
        Visceral fat cannot be measured from photos; waist-to-height ratio under 0.50 is a practical proxy.
      </p>
      {preferences.photoOnlyMode ? (
        <p className="notice">Photo-only mode is on, so photo scores are hidden.</p>
      ) : (
        <>
          <section className="grid-4">
            {ZONES.map((z) => {
              const list = officialOnly(zonePhotos(z));
              const latest = list[list.length - 1];
              const rated = list.flatMap((p) =>
                p.compositeScore === null ? [] : [p.compositeScore]
              );
              const delta =
                rated.length > 1
                  ? Math.round((rated[rated.length - 1] - rated[0]) * 10) / 10
                  : null;
              const faceEnergy =
                z === "face" && latest
                  ? getFaceEnergyLabel(latest.scores.energy)
                  : null;
              return (
                <div className="card" key={z}>
                  <div className="kpi-label">{ZONE_META[z].label} Index</div>
                  <div className="kpi-value">
                    {rated.length ? rated[rated.length - 1] : "—"}
                    <span className="kpi-sub"> /100</span>
                  </div>
                  <div className="kpi-sub">
                    {delta !== null
                      ? `${delta >= 0 ? "+" : ""}${delta} vs first`
                      : `${list.length} check-in(s)`}
                  </div>
                  {faceEnergy && (
                    <div style={{ marginTop: 6 }}>
                      <span className={`badge ${faceEnergy.badgeClass}`}>
                        {faceEnergy.label}
                        {latest?.scores.energy !== undefined
                          ? ` (${latest.scores.energy}/10)`
                          : ""}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </section>

        <div className="grid-2">
          {ZONES.map((z) => {
            const points = officialOnly(zonePhotos(z)).map((p) => ({
              date: p.date,
              score: p.compositeScore ?? undefined,
              energy:
                z === "face" && p.scores.energy !== undefined
                  ? p.scores.energy
                  : undefined,
            }));
            return (
              <div className="card" key={z}>
                <h3>
                  {ZONE_META[z].label} Trend{" "}
                  <span className="kpi-sub">({ZONE_META[z].subtitle})</span>
                </h3>
                {points.length === 0 ? (
                  <div className="empty-state">No photos yet for this zone.</div>
                ) : (
                  <div style={{ width: "100%", height: 240 }}>
                    <ResponsiveContainer>
                      <LineChart data={points}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2dfd7" />
                        <XAxis dataKey="date" fontSize={12} />
                        <YAxis yAxisId="left" domain={[0, 100]} fontSize={12} />
                        {z === "face" && (
                          <YAxis yAxisId="right" orientation="right" domain={[0, 10]} fontSize={12} />
                        )}
                        <Tooltip />
                        <Legend />
                        <Line
                          yAxisId="left"
                          type="monotone"
                          dataKey="score"
                          connectNulls
                          name="Composite (0–100)"
                          stroke="#1f5f4a"
                          strokeWidth={2.5}
                          dot={{ r: 4 }}
                          isAnimationActive={false}
                        />
                        {z === "face" && (
                          <Line
                            yAxisId="right"
                            type="monotone"
                            dataKey="energy"
                            name="Energy (0–10)"
                            stroke="#92400e"
                            strokeWidth={2}
                            strokeDasharray="4 4"
                            dot={{ r: 3 }}
                            isAnimationActive={false}
                          />
                        )}
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            );
          })}
        </div>
        </>
      )}
    </div>
  );
}
