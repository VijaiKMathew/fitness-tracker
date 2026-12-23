import { useCallback, useState } from "react";
import {
  CONTEXT_LABELS,
  ZONE_META,
  computeCompositeScore,
  type AlbumType,
  type CameraType,
  type PhotoContext,
  type PhotoEntry,
  type ZoneId,
} from "../core/metrics";
import { todayLocalISO } from "../core/date";
import { checkQuality, prepareImage } from "../app/image";
import type { ViewProps } from "../app/types";
import { BulkImport } from "./BulkImport";
import { CameraStudio } from "./CameraStudio";
import { Chips } from "./Chips";
import { RubricSliders } from "./Rubric";
import { ALBUMS, ZONES } from "./Vault";

export function Capture(props: ViewProps) {
  const { store, data, images, actions, blur } = props;
  const [date, setDate] = useState(todayLocalISO());
  const [zone, setZone] = useState<ZoneId>("abs");
  const [context, setContext] = useState<PhotoContext>("morning_fasted");
  const [album, setAlbum] = useState<AlbumType>("official");
  const [camera, setCamera] = useState<CameraType>("rear_distance");
  const [lighting, setLighting] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [scores, setScores] = useState<Record<string, number>>({});
  const [notes, setNotes] = useState("");
  const [image, setImage] = useState("");
  const [warnings, setWarnings] = useState<string[]>([]);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [saved, setSaved] = useState("");
  const [fileKey, setFileKey] = useState(0);

  const previous = data.photoEntries
    .filter((p) => p.zone === zone)
    .sort((a, b) => a.date.localeCompare(b.date))
    .pop();

  const accept = useCallback((url: string) => {
    setImage(url);
    setSaved("");
    setCameraOpen(false);
    checkQuality(url).then(setWarnings).catch(() => setWarnings([]));
  }, []);

  const pick = async (file?: File) => {
    if (!file) return;
    try {
      accept(await prepareImage(file));
    } catch (error) {
      setImage("");
      actions.report((error as Error).message);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!image) return;
    const entry: PhotoEntry = {
      id: crypto.randomUUID(),
      date,
      zone,
      context,
      albumType: album,
      cameraType: camera,
      lighting: lighting || undefined,
      tags: tags.length ? tags : undefined,
      scores,
      scoreSource: Object.keys(scores).length ? "human" : undefined,
      compositeScore: computeCompositeScore(zone, scores),
      notes: notes.trim() || undefined,
    };
    const ok = await actions.run(
      () => store.createPhoto(entry, image),
      (d) => ({ photoEntries: [...d.photoEntries, entry] })
    );
    if (!ok) return;
    setImage("");
    setScores({});
    setNotes("");
    setTags([]);
    setWarnings([]);
    setFileKey((k) => k + 1);
    setSaved(`Saved your ${ZONE_META[zone].label} check-in.`);
  };

  const select = <T extends string>(
    id: string,
    label: string,
    value: T,
    set: (v: T) => void,
    options: Array<[string, string]>
  ) => (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <select id={id} value={value} onChange={(e) => set(e.target.value as T)}>
        {options.map(([k, v]) => (
          <option key={k} value={k}>{v}</option>
        ))}
      </select>
    </div>
  );

  return (
    <div className="stack">
      <form className="card" onSubmit={submit}>
        <h2>New Photo Check-in</h2>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="photo-date">Date</label>
            <input id="photo-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
          </div>
          {select("photo-zone", "Zone", zone, (z: ZoneId) => { setZone(z); setScores({}); },
            ZONES.map((z) => [z, ZONE_META[z].label]))}
          {select("photo-context", "Capture context", context, setContext, Object.entries(CONTEXT_LABELS))}
          {select("photo-album", "Album", album, setAlbum, Object.entries(ALBUMS))}
          {select("photo-camera", "Camera / distance", camera, setCamera, [
            ["rear_distance", "Rear camera (5–6 ft)"],
            ["front_close", "Front selfie (close)"],
            ["imported", "Imported / gallery"],
          ])}
          {select("photo-light", "Lighting", lighting, setLighting, [
            ["", "Not noted"], ["daylight", "Daylight"], ["indoor", "Indoor"], ["dim", "Dim"],
          ])}
        </div>
        <div style={{ marginTop: 12 }}>
          <Chips value={tags} onChange={setTags} />
        </div>

        <div className="field" style={{ marginTop: 12 }}>
          <label htmlFor="photo-file">Photo file</label>
          <input key={fileKey} id="photo-file" type="file" accept="image/*" onChange={(e) => pick(e.target.files?.[0])} />
        </div>
        {cameraOpen ? (
          <CameraStudio
            facing={camera === "front_close" ? "user" : "environment"}
            ghost={previous && images[previous.id]}
            blur={blur}
            onCapture={accept}
            onClose={() => setCameraOpen(false)}
          />
        ) : (
          <button type="button" className="btn" style={{ marginTop: 8 }} onClick={() => setCameraOpen(true)}>
            Use camera
          </button>
        )}
        {image && (
          <div style={{ maxWidth: 240, marginTop: 10 }}>
            <img src={image} alt="Selected photo preview" className={`photo-thumb ${blur ? "blurred" : ""}`} />
          </div>
        )}
        {warnings.map((w) => (
          <div key={w} className="warn-banner">{w}</div>
        ))}

        {!data.preferences.photoOnlyMode && (
          <details style={{ marginTop: 14 }}>
            <summary>Rate it now (optional)</summary>
            <RubricSliders zone={zone} scores={scores} onChange={setScores} />
          </details>
        )}
        <div className="field" style={{ marginTop: 12 }}>
          <label htmlFor="photo-notes">Notes</label>
          <input id="photo-notes" type="text" value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>
        <button className="btn btn-primary" type="submit" disabled={!image} style={{ marginTop: 14 }}>
          Save Photo Check-in
        </button>
        {!image && <span className="kpi-sub"> Choose or take a photo first.</span>}
        <div role="status" className="kpi-sub">{saved}</div>
      </form>
      <BulkImport {...props} />
    </div>
  );
}
