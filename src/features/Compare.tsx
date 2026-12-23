import { useState } from "react";
import { officialOnly } from "../core/habits";
import { CONTEXT_LABELS, ZONE_META, getFaceEnergyLabel, type ZoneId } from "../core/metrics";
import type { ViewProps } from "../app/types";
import { Timelapse } from "./Timelapse";
import { ZONES } from "./Vault";

type CompareMode = "wipe" | "side_by_side" | "fade";

export function Compare({ data, images, blur }: ViewProps) {
  const [cmpZone, setCmpZone] = useState<ZoneId>("abs");
  const [cmpMode, setCmpMode] = useState<CompareMode>("wipe");
  const [cmpBeforeId, setCmpBeforeId] = useState("");
  const [cmpAfterId, setCmpAfterId] = useState("");
  const [sliderPct, setSliderPct] = useState(50);
  const hideScores = data.preferences.photoOnlyMode;

  const cmpList = data.photoEntries
    .filter((p) => p.zone === cmpZone)
    .sort((a, b) => a.date.localeCompare(b.date));
  const cmpBefore = cmpList.find((p) => p.id === cmpBeforeId) ?? cmpList[0] ?? null;
  const cmpAfter = cmpList.find((p) => p.id === cmpAfterId) ?? cmpList[cmpList.length - 1] ?? null;

  /** Date plus the body numbers logged on or before it. */
  const badge = (date: string) => {
    const entry = data.bodyEntries
      .filter((b) => b.date <= date)
      .sort((a, b) => a.date.localeCompare(b.date))
      .pop();
    if (!entry || data.preferences.hideBmiWeight) return date;
    return [date, `${entry.weightKg.toFixed(1)} kg`, entry.waistCm && `waist ${entry.waistCm} cm`]
      .filter(Boolean)
      .join(" · ");
  };

  return (
        <div className="card">
          <h2>Before / After</h2>
          <div className="form-grid" style={{ marginTop: 10 }}>
            <div className="field">
              <label htmlFor="cmp-zone">Zone</label>
              <select
                id="cmp-zone"
                value={cmpZone}
                onChange={(e) => {
                  setCmpZone(e.target.value as ZoneId);
                  setCmpBeforeId("");
                  setCmpAfterId("");
                }}
              >
                {ZONES.map((z) => (
                  <option key={z} value={z}>
                    {ZONE_META[z].label}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="cmp-before">Before</label>
              <select
                id="cmp-before"
                value={cmpBefore?.id ?? ""}
                onChange={(e) => setCmpBeforeId(e.target.value)}
              >
                {cmpList.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.date}{hideScores ? "" : ` — ${p.compositeScore === null ? "Not rated" : `${p.compositeScore}/100`}`} ({CONTEXT_LABELS[p.context]})
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="cmp-after">After</label>
              <select
                id="cmp-after"
                value={cmpAfter?.id ?? ""}
                onChange={(e) => setCmpAfterId(e.target.value)}
              >
                {cmpList.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.date}{hideScores ? "" : ` — ${p.compositeScore === null ? "Not rated" : `${p.compositeScore}/100`}`} ({CONTEXT_LABELS[p.context]})
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="cmp-mode">Mode</label>
              <select
                id="cmp-mode"
                value={cmpMode}
                onChange={(e) => setCmpMode(e.target.value as CompareMode)}
              >
                <option value="wipe">Wipe Slider</option>
                <option value="side_by_side">Side-by-Side</option>
                <option value="fade">Cross-Dissolve Fade</option>
              </select>
            </div>
          </div>

          {!cmpBefore || !cmpAfter || cmpList.length < 2 ? (
            <div className="empty-state">
              Add at least 2 photos of{" "}
              <strong>{ZONE_META[cmpZone].label}</strong> to unlock the
              before and after view.
            </div>
          ) : (
            <>
              {cmpBefore.context !== cmpAfter.context && (
                <div className="warn-banner">
                  Context mismatch: comparing{" "}
                  <strong>{CONTEXT_LABELS[cmpBefore.context]}</strong> vs{" "}
                  <strong>{CONTEXT_LABELS[cmpAfter.context]}</strong>. Pump or
                  lighting differences may skew visual comparison.
                </div>
              )}
              {cmpBefore.cameraType &&
                cmpAfter.cameraType &&
                cmpBefore.cameraType !== cmpAfter.cameraType && (
                  <div className="warn-banner">
                    Camera distance mismatch: {cmpBefore.cameraType} vs{" "}
                    {cmpAfter.cameraType}.
                  </div>
                )}

              {cmpMode === "side_by_side" ? (
                <div className="grid-2" style={{ marginTop: 12 }}>
                  <div className="card" style={{ padding: 10 }}>
                    {images[cmpBefore.id] && (
                      <img
                        src={images[cmpBefore.id]}
                        alt="Before"
                        className={`photo-thumb ${blur ? "blurred" : ""}`}
                      />
                    )}
                    <div className="kpi-sub" style={{ marginTop: 6 }}>
                      Before · {badge(cmpBefore.date)}
                    </div>
                  </div>
                  <div className="card" style={{ padding: 10 }}>
                    {images[cmpAfter.id] && (
                      <img
                        src={images[cmpAfter.id]}
                        alt="After"
                        className={`photo-thumb ${blur ? "blurred" : ""}`}
                      />
                    )}
                    <div className="kpi-sub" style={{ marginTop: 6 }}>
                      After · {badge(cmpAfter.date)}
                    </div>
                  </div>
                </div>
              ) : (
                <div
                  className="compare-stage"
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    const rect = e.currentTarget.getBoundingClientRect();
                    const pct = Math.round(Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100)));
                    setSliderPct(pct);
                  }}
                  onPointerMove={(e) => {
                    if (e.buttons !== 1) return;
                    const rect = e.currentTarget.getBoundingClientRect();
                    const pct = Math.round(Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100)));
                    setSliderPct(pct);
                  }}
                >
                  {images[cmpAfter.id] && (
                    <img
                      src={images[cmpAfter.id]}
                      alt={`After: ${ZONE_META[cmpZone].label} photo from ${cmpAfter.date}`}
                      className={blur ? "blurred" : ""}
                    />
                  )}
                  {images[cmpBefore.id] && (
                    <img
                      src={images[cmpBefore.id]}
                      alt={`Before: ${ZONE_META[cmpZone].label} photo from ${cmpBefore.date}`}
                      className={blur ? "blurred" : ""}
                      style={
                        cmpMode === "wipe"
                          ? { clipPath: `inset(0 ${100 - sliderPct}% 0 0)` }
                          : { opacity: sliderPct / 100 }
                      }
                    />
                  )}
                  {cmpMode === "wipe" && (
                    <div
                      className="compare-divider"
                      style={{ left: `${sliderPct}%` }}
                    />
                  )}
                </div>
              )}

              {cmpMode !== "side_by_side" && (
                <div
                  className="field"
                  style={{ maxWidth: 520, margin: "12px auto 0" }}
                >
                  <label htmlFor="cmp-slider">
                    Drag slider ({sliderPct}% Before / {100 - sliderPct}% After) —
                    Delta:{" "}
                    <strong>
                      {hideScores
                        ? "hidden"
                        : cmpBefore.compositeScore === null || cmpAfter.compositeScore === null
                        ? "not rated"
                        : `${cmpAfter.compositeScore >= cmpBefore.compositeScore ? "+" : ""}${(
                            cmpAfter.compositeScore - cmpBefore.compositeScore
                          ).toFixed(1)} pts`}
                    </strong>
                  </label>
                  <input
                    id="cmp-slider"
                    type="range"
                    min={0}
                    max={100}
                    value={sliderPct}
                    onChange={(e) => setSliderPct(Number(e.target.value))}
                  />
                </div>
              )}

              {cmpZone === "face" && !hideScores && (() => {
                const beforeInfo = getFaceEnergyLabel(cmpBefore.scores.energy);
                const afterInfo = getFaceEnergyLabel(cmpAfter.scores.energy);
                const energyDelta =
                  cmpBefore.scores.energy !== undefined &&
                  cmpAfter.scores.energy !== undefined
                    ? cmpAfter.scores.energy - cmpBefore.scores.energy
                    : null;
                return (
                  <div
                    className="notice"
                    style={{ maxWidth: 520, margin: "12px auto 0" }}
                  >
                    Face Energy / Alertness:{" "}
                    <span className={`badge ${beforeInfo.badgeClass}`}>
                      {beforeInfo.label}
                      {cmpBefore.scores.energy !== undefined
                        ? ` (${cmpBefore.scores.energy}/10)`
                        : ""}
                    </span>{" "}
                    →{" "}
                    <span className={`badge ${afterInfo.badgeClass}`}>
                      {afterInfo.label}
                      {cmpAfter.scores.energy !== undefined
                        ? ` (${cmpAfter.scores.energy}/10)`
                        : ""}
                    </span>
                    {energyDelta !== null && (
                      <>
                        {" "}
                        ·{" "}
                        <strong>
                          {energyDelta >= 0 ? "+" : ""}
                          {energyDelta.toFixed(1)} / 10
                        </strong>
                      </>
                    )}
                  </div>
                );
              })()}
            </>
          )}
          <Timelapse
            photos={officialOnly(cmpList)}
            images={images}
            body={data.bodyEntries}
            showWeight={!data.preferences.hideBmiWeight}
          />
        </div>
  );
}
