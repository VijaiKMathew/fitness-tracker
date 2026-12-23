import { useEffect, useRef, useState } from "react";
import { drawCover } from "../app/image";

export function CameraStudio({
  facing,
  ghost,
  blur,
  onCapture,
  onClose,
}: {
  facing: "user" | "environment";
  ghost?: string;
  blur?: boolean;
  onCapture: (dataUrl: string) => void;
  onClose: () => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const [opacity, setOpacity] = useState(30);
  const [delay, setDelay] = useState(3);
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    let stream: MediaStream | undefined;
    let cancelled = false;
    setReady(false);
    const request = navigator.mediaDevices?.getUserMedia({ video: { facingMode: facing }, audio: false });
    if (!request) {
      setError("This browser has no camera access. Choose a photo file instead.");
      return;
    }
    request
      .then((s) => {
        if (cancelled) return s.getTracks().forEach((t) => t.stop());
        stream = s;
        video.current!.srcObject = s;
      })
      .catch(() => setError("Camera not available or permission denied. Choose a photo file instead."));
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [facing]);

  useEffect(() => {
    if (count === null) return;
    if (count === 0) {
      const canvas = document.createElement("canvas");
      canvas.width = 1080;
      canvas.height = 1350;
      drawCover(canvas.getContext("2d")!, video.current as never, 1080, 1350);
      setCount(null);
      onCapture(canvas.toDataURL("image/jpeg", 0.9));
      return;
    }
    const timer = setTimeout(() => setCount(count - 1), 1000);
    return () => clearTimeout(timer);
  }, [count, onCapture]);

  if (error) {
    return (
      <div className="warn-banner" role="alert">
        {error}{" "}
        <button type="button" className="btn" onClick={onClose}>Close camera</button>
      </div>
    );
  }

  return (
    <div>
      <div className="compare-stage camera-stage">
        <video ref={video} autoPlay playsInline muted onLoadedMetadata={() => setReady(true)} />
        {ghost && <img src={ghost} alt="" className={blur ? "blurred" : undefined} style={{ opacity: opacity / 100 }} />}
        <div className="guide-grid" aria-hidden="true" />
        <div className="countdown" role="status">{count || ""}</div>
      </div>
      <div className="form-grid" style={{ marginTop: 8 }}>
        {ghost && (
          <div className="field">
            <label htmlFor="ghost">Previous photo overlay ({opacity}%)</label>
            <input id="ghost" type="range" min={0} max={80} value={opacity} onChange={(e) => setOpacity(Number(e.target.value))} />
          </div>
        )}
        <div className="field">
          <label htmlFor="delay">Self-timer</label>
          <select id="delay" value={delay} onChange={(e) => setDelay(Number(e.target.value))}>
            {[3, 5, 10].map((s) => (
              <option key={s} value={s}>{s} seconds</option>
            ))}
          </select>
        </div>
      </div>
      <p className="kpi-sub">Same spot, same distance, same light. Keep the camera at chest height and level.</p>
      <div className="chips">
        <button type="button" className="btn btn-primary" disabled={!ready || count !== null} onClick={() => setCount(delay)}>
          Take photo
        </button>
        <button type="button" className="btn" onClick={onClose}>Close camera</button>
      </div>
    </div>
  );
}
