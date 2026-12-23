/** Cheap blur and exposure hints from a small greyscale sample of the photo. */
export function qualityWarnings(rgba: Uint8ClampedArray, width: number, height: number): string[] {
  const grey = new Float32Array(width * height);
  let sum = 0;
  for (let i = 0; i < grey.length; i++) {
    grey[i] = 0.299 * rgba[i * 4] + 0.587 * rgba[i * 4 + 1] + 0.114 * rgba[i * 4 + 2];
    sum += grey[i];
  }
  const mean = sum / grey.length;
  let lapSum = 0;
  let lapSq = 0;
  let n = 0;
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x;
      const lap = 4 * grey[i] - grey[i - 1] - grey[i + 1] - grey[i - width] - grey[i + width];
      lapSum += lap;
      lapSq += lap * lap;
      n += 1;
    }
  }
  const variance = n ? lapSq / n - (lapSum / n) ** 2 : 0;
  const out: string[] = [];
  if (mean < 60) out.push("This photo looks dark. More even light will compare better.");
  if (mean > 205) out.push("This photo looks very bright. Details may be washed out.");
  if (variance < 40) out.push("This photo may be blurry. Hold the camera still or use the timer.");
  return out;
}
