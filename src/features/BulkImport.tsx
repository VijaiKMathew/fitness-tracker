import { useEffect, useRef, useState } from "react";
import { ZONE_META, type PhotoEntry, type ZoneId } from "../core/metrics";
import { todayLocalISO } from "../core/date";
import { drawCover, loadImage, prepareImage } from "../app/image";
import type { ViewProps } from "../app/types";
import { ZONES } from "./Vault";

/** Adds older photos one by one, lining each up with the zone's earliest official photo. */
export function BulkImport({ store, data, images, actions, blur }: ViewProps) {
  const [files, setFiles] = useState<File[]>([]);
  const [source, setSource] = useState<HTMLImageElement | null>(null);
  const [zone, setZone] = useState<ZoneId>("abs");
  const [date, setDate] = useState(todayLocalISO());
  const [crop, setCrop] = useState({ zoom: 1, x: 0, y: 0, ghost: 30 });
  const canvas = useRef<HTMLCanvasElement>(null);
  const file = files[0];

  const baseline = data.photoEntries
    .filter((p) => p.zone === zone && (p.albumType ?? "official") === "official")
    .sort((a, b) => a.date.localeCompare(b.date))[0];

  useEffect(() => {
    setSource(null);
    if (!file) return;
    let cancelled = false;
    setDate(todayLocalISO(new Date(file.lastModified)));
    setCrop((c) => ({ ...c, zoom: 1, x: 0, y: 0 }));
    prepareImage(file)
      .then(loadImage)
      .then((img) => !cancelled && setSource(img))
      .catch((e: Error) => {
        actions.report(`${file.name}: ${e.message}`);
        setFiles((list) => list.slice(1));
      });
    return () => {
      cancelled = true;
    };
  }, [file]);

  useEffect(() => {
    const context = canvas.current?.getContext("2d");
    if (context && source) drawCover(context, source, 1080, 1350, crop.zoom, crop.x, crop.y);
  }, [source, crop.zoom, crop.x, crop.y]);

  const save = async () => {
    const entry: PhotoEntry = {
      id: crypto.randomUUID(),
      date,
      zone,
      context: "other",
      albumType: "official",
      cameraType: "imported",
      scores: {},
      compositeScore: null,
    };
    const url = canvas.current!.toDataURL("image/jpeg", 0.9);
    const ok = await actions.run(
      () => store.createPhoto(entry, url),
      (d) => ({ photoEntries: [...d.photoEntries, entry] })
    );
    if (ok) setFiles((list) => list.slice(1));
  };

  const slider = (key: keyof typeof crop, label: string, min: number, max: number, step: number) => (
    <div className="field">
      <label htmlFor={`crop-${key}`}>{label}</label>
      <input
        id={`crop-${key}`}
        type="range"
        min={min}
        max={max}
        step={step}
        value={crop[key]}
        onChange={(e) => setCrop({ ...crop, [key]: Number(e.target.value) })}
      />
    </div>
  );

  return (
    <details className="card">
      <summary>Bulk import older photos</summary>
      <div className="field" style={{ marginTop: 10 }}>
        <label htmlFor="bulk">Choose several photos</label>
        <input
          id="bulk"
          type="file"
          accept="image/*"
          multiple
          onChange={(e) => {
            setFiles([...(e.target.files ?? [])]);
            e.target.value = "";
          }}
        />
      </div>
      {file && (
        <>
          <p role="status">{files.length} to go · {file.name}</p>
          <div className="compare-stage">
            <canvas ref={canvas} width={1080} height={1350} aria-label="Crop preview" className={blur ? "blurred" : undefined} />
            {baseline && images[baseline.id] && (
              <img src={images[baseline.id]} alt="" className={blur ? "blurred" : undefined} style={{ opacity: crop.ghost / 100 }} />
            )}
          </div>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="bulk-zone">Zone</label>
              <select id="bulk-zone" value={zone} onChange={(e) => setZone(e.target.value as ZoneId)}>
                {ZONES.map((z) => (
                  <option key={z} value={z}>{ZONE_META[z].label}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="bulk-date">Date</label>
              <input id="bulk-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            {slider("zoom", "Zoom", 1, 3, 0.05)}
            {slider("x", "Move left or right", -1, 1, 0.05)}
            {slider("y", "Move up or down", -1, 1, 0.05)}
            {baseline && slider("ghost", "Baseline overlay", 0, 80, 1)}
          </div>
          <div className="chips" style={{ marginTop: 10 }}>
            <button type="button" className="btn btn-primary" disabled={!source || !date} onClick={save}>
              Save and next
            </button>
            <button type="button" className="btn" onClick={() => setFiles((l) => l.slice(1))}>Skip</button>
          </div>
        </>
      )}
    </details>
  );
}
