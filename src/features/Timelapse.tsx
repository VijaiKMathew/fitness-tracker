import { useEffect, useState } from "react";
import type { BodyEntry, PhotoEntry } from "../core/metrics";
import { drawCover, loadImage } from "../app/image";

const W = 720;
const H = 900;

export function Timelapse({
  photos,
  images,
  body,
  showWeight,
}: {
  photos: PhotoEntry[];
  images: Record<string, string>;
  body: BodyEntry[];
  showWeight: boolean;
}) {
  const [seconds, setSeconds] = useState(1);
  const [video, setVideo] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => () => URL.revokeObjectURL(video), [video]);
  const key = photos.map((p) => p.id).join(",");
  useEffect(() => setVideo(""), [key]);

  const create = async () => {
    if (typeof MediaRecorder === "undefined" || !HTMLCanvasElement.prototype.captureStream) {
      setStatus("This browser cannot record video.");
      return;
    }
    setStatus("Creating the timelapse…");
    setVideo("");
    try {
      const canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      const context = canvas.getContext("2d")!;
      const stream = canvas.captureStream(30);
      const recorder = new MediaRecorder(stream, { mimeType: "video/webm" });
      const chunks: Blob[] = [];
      recorder.ondataavailable = (e) => chunks.push(e.data);
      const stopped = new Promise((resolve) => (recorder.onstop = resolve));
      const frames = await Promise.all(photos.map((p) => loadImage(images[p.id])));
      recorder.start();
      for (const [i, frame] of frames.entries()) {
        const date = photos[i].date;
        const weight = [...body]
          .filter((b) => b.date <= date)
          .sort((a, b) => a.date.localeCompare(b.date))
          .pop()?.weightKg;
        const stamp = showWeight && weight ? `${date} · ${weight.toFixed(1)} kg` : date;
        const end = performance.now() + seconds * 1000;
        // Redraw through the frame's duration so the recorder keeps receiving it.
        while (performance.now() < end) {
          drawCover(context, frame, W, H);
          context.fillStyle = "rgba(0,0,0,0.6)";
          context.fillRect(0, H - 56, W, 56);
          context.fillStyle = "#fff";
          context.font = "28px system-ui";
          context.fillText(stamp, 20, H - 19);
          await new Promise((r) => setTimeout(r, 50));
        }
      }
      recorder.stop();
      await stopped;
      stream.getTracks().forEach((t) => t.stop());
      setVideo(URL.createObjectURL(new Blob(chunks, { type: "video/webm" })));
      setStatus("Ready. The video is not blurred, so keep it private.");
    } catch {
      setStatus("The timelapse could not be created.");
    }
  };

  return (
    <div style={{ marginTop: 16 }}>
      <h3>Timelapse (official photos)</h3>
      {photos.length < 2 ? (
        <p className="kpi-sub">Two official photos of this zone are needed.</p>
      ) : (
        <div className="chips">
          <label htmlFor="speed" className="kpi-sub">Seconds per photo</label>
          <select id="speed" value={seconds} onChange={(e) => setSeconds(Number(e.target.value))}>
            {[0.3, 0.6, 1, 2].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <button type="button" className="btn" onClick={create} disabled={photos.some((p) => !images[p.id])}>
            Create timelapse
          </button>
        </div>
      )}
      <div role="status" className="kpi-sub">{status}</div>
      {video && (
        <div style={{ maxWidth: 360 }}>
          <video src={video} controls loop style={{ width: "100%" }} />
          <a className="btn" href={video} download="physiquelog-timelapse.webm">Download WebM</a>
        </div>
      )}
    </div>
  );
}
