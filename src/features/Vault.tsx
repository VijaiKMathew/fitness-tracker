import { useState } from "react";
import { Trash2 } from "lucide-react";
import {
  CONTEXT_LABELS,
  ZONE_META,
  computeCompositeScore,
  getFaceEnergyLabel,
  type AlbumType,
  type PhotoEntry,
  type ZoneId,
} from "../core/metrics";
import type { ViewProps } from "../app/types";
import type { Suggestion } from "../storage/types";
import { RubricSliders } from "./Rubric";

export const ZONES = Object.keys(ZONE_META) as ZoneId[];
export const ALBUMS: Record<AlbumType, string> = {
  official: "Official Baseline",
  motivation_pump: "Pump / Motivation",
};

function PhotoCard({ photo, props }: { photo: PhotoEntry; props: ViewProps }) {
  const { store, images, actions, blur, data } = props;
  const [draft, setDraft] = useState<Record<string, number> | null>(null);
  const [suggestion, setSuggestion] = useState<Suggestion | null>(null);
  const [status, setStatus] = useState("");
  const hideScores = data.preferences.photoOnlyMode;
  const label = ZONE_META[photo.zone].label;

  const save = (scores: Record<string, number>, scoreSource: PhotoEntry["scoreSource"]) => {
    const next: PhotoEntry = {
      ...photo,
      scores,
      scoreSource,
      compositeScore: computeCompositeScore(photo.zone, scores),
    };
    return actions.run(
      () => store.updatePhoto(next),
      (d) => ({ photoEntries: d.photoEntries.map((p) => (p.id === photo.id ? next : p)) })
    );
  };

  const suggest = async () => {
    setStatus("Asking the local AI. This can take a minute…");
    setSuggestion(null);
    try {
      setSuggestion(await store.suggest!(photo.id));
      setStatus("");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "The local AI is not available right now.");
    }
  };

  const remove = () => {
    if (!window.confirm(`Delete the ${label} photo from ${photo.date}? This cannot be undone.`)) return;
    actions.run(
      () => store.deletePhoto(photo.id),
      (d) => ({ photoEntries: d.photoEntries.filter((p) => p.id !== photo.id) })
    );
  };

  return (
    <div className="card" style={{ padding: 10 }}>
      {images[photo.id] && (
        <img
          src={images[photo.id]}
          alt={`${label} ${photo.date}`}
          className={`photo-thumb ${blur ? "blurred" : ""}`}
        />
      )}
      <div style={{ marginTop: 8 }}>
        <strong>{label}</strong>{" "}
        {!hideScores && <span className="badge badge-accent">{photo.compositeScore ?? "Not rated"}</span>}
        <div className="kpi-sub">
          {photo.date} · {CONTEXT_LABELS[photo.context]}
          {photo.albumType === "motivation_pump" && " · Pump"}
          {photo.tags?.length ? ` · ${photo.tags.join(", ")}` : ""}
          {photo.scoreSource === "ai_accepted" && !hideScores && " · AI scores accepted"}
        </div>
        {photo.zone === "face" && !hideScores && (
          <span className={`badge ${getFaceEnergyLabel(photo.scores.energy).badgeClass}`}>
            {getFaceEnergyLabel(photo.scores.energy).label}
            {photo.scores.energy !== undefined ? ` · ${photo.scores.energy}/10` : ""}
          </span>
        )}
      </div>
      <div className="chips" style={{ marginTop: 8 }}>
        {!hideScores && (
          <button type="button" className="btn" aria-expanded={draft !== null} onClick={() => setDraft(draft ? null : photo.scores)}>
            {draft ? "Close" : "Rate"}
          </button>
        )}
        {!hideScores && store.suggest && (
          <button type="button" className="btn" onClick={suggest}>
            Suggest score (experimental)
          </button>
        )}
        <button type="button" className="btn btn-danger" aria-label="Delete photo" onClick={remove}>
          <Trash2 size={14} />
        </button>
      </div>
      <div role="status" className="kpi-sub">{status}</div>
      {suggestion && !hideScores && (
        <div className="notice">
          <strong>AI suggestion</strong> ({suggestion.model}). Nothing is saved unless you choose it.
          <div>
            <strong>Experimental:</strong> these scores may not reflect your photo. Do not use them to judge
            progress.
          </div>
          <ul>
            {ZONE_META[photo.zone].fields.map((f) => (
              <li key={f.key}>
                {f.label}: AI {suggestion.scores[f.key]} · yours {photo.scores[f.key] ?? "not rated"}
              </li>
            ))}
          </ul>
          <div className="chips">
            <button
              type="button"
              className="btn"
              onClick={async () => {
                if (await save(suggestion.scores, "ai_accepted")) setSuggestion(null);
              }}
            >
              Use AI scores
            </button>
            <button type="button" className="btn" onClick={() => setSuggestion(null)}>
              Keep mine
            </button>
          </div>
        </div>
      )}
      {draft && (
        <div>
          <RubricSliders zone={photo.zone} scores={draft} onChange={setDraft} idPrefix={photo.id} />
          <button
            type="button"
            className="btn btn-primary"
            style={{ marginTop: 8 }}
            onClick={async () => {
              if (await save(draft, "human")) setDraft(null);
            }}
          >
            Save ratings
          </button>
        </div>
      )}
    </div>
  );
}

export function Vault(props: ViewProps) {
  const [zone, setZone] = useState<ZoneId | "all">("all");
  const [album, setAlbum] = useState<AlbumType | "all">("all");
  const all = props.data.photoEntries;
  const shown = all
    .filter((p) => zone === "all" || p.zone === zone)
    .filter((p) => album === "all" || (p.albumType ?? "official") === album)
    .sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="card">
      <h2>Saved Check-ins ({all.length})</h2>
      <div className="form-grid">
        <div className="field">
          <label htmlFor="vault-zone">Zone</label>
          <select id="vault-zone" value={zone} onChange={(e) => setZone(e.target.value as ZoneId | "all")}>
            <option value="all">All zones</option>
            {ZONES.map((z) => (
              <option key={z} value={z}>{ZONE_META[z].label}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="vault-album">Album</label>
          <select id="vault-album" value={album} onChange={(e) => setAlbum(e.target.value as AlbumType | "all")}>
            <option value="all">All albums</option>
            {Object.entries(ALBUMS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </div>
      </div>
      {shown.length === 0 ? (
        <div className="empty-state">
          <p>{all.length ? "No photos match these filters." : "No photos yet."}</p>
          {!all.length && (
            <button type="button" className="btn" onClick={() => props.go("capture")}>
              Take your first one
            </button>
          )}
        </div>
      ) : (
        <div className="grid-2" style={{ marginTop: 12 }}>
          {shown.map((p) => (
            <PhotoCard key={p.id} photo={p} props={props} />
          ))}
        </div>
      )}
    </div>
  );
}
