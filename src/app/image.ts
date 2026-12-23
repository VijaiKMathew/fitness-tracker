import { qualityWarnings } from "../core/quality";

export const MAX_FILE_BYTES = 15 * 1024 * 1024;
const MAX_SIDE = 2048;

/** Re-encodes as JPEG: applies orientation, caps the size and drops EXIF/GPS. */
export async function prepareImage(file: Blob): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("Please choose an image file.");
  if (file.size > MAX_FILE_BYTES) throw new Error("Image must be 15 MB or smaller.");
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error("This image could not be read. Try a JPEG, PNG or WebP photo.");
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.9);
}

export const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Image could not be loaded."));
    img.src = src;
  });

export async function checkQuality(dataUrl: string): Promise<string[]> {
  const img = await loadImage(dataUrl);
  const width = 160;
  const height = Math.max(3, Math.round((img.height / img.width) * width));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d")!;
  context.drawImage(img, 0, 0, width, height);
  return qualityWarnings(context.getImageData(0, 0, width, height).data, width, height);
}

/** Draws `img` to cover a w×h canvas, with optional zoom and pan (-1..1). */
export function drawCover(
  context: CanvasRenderingContext2D,
  img: CanvasImageSource & { width: number; height: number },
  w: number,
  h: number,
  zoom = 1,
  panX = 0,
  panY = 0
) {
  const iw = img instanceof HTMLVideoElement ? img.videoWidth : img.width;
  const ih = img instanceof HTMLVideoElement ? img.videoHeight : img.height;
  const scale = Math.max(w / iw, h / ih) * zoom;
  const dw = iw * scale;
  const dh = ih * scale;
  context.drawImage(img, ((w - dw) / 2) * (1 - panX), ((h - dh) / 2) * (1 - panY), dw, dh);
}
