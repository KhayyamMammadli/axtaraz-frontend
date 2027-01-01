// Local advisory only. Sample the same size regardless of camera resolution.
const side = 160;
export type PhotoCheck = { identity?: string; warning?: string };

export function qualityWarning(width: number, height: number, pixels: Uint8ClampedArray) {
  if (Math.min(width, height) < 480) return `Ölçüsü kiçikdir (${width} × ${height})`;
  const grey = new Float32Array(side * side);
  let dark = 0, bright = 0;
  for (let i = 0; i < grey.length; i++) {
    const p = i * 4;
    const value = grey[i] = .299 * pixels[p] + .587 * pixels[p + 1] + .114 * pixels[p + 2];
    if (value < 26) dark++;
    if (value > 233) bright++;
  }
  if (dark > grey.length * .96) return "Şəkil çox qaranlıqdır";
  if (bright > grey.length * .96) return "Şəkil çox işıqlıdır";

  // Conservative: even a few crisp edges can indicate a small product on a plain background.
  let edges = 0;
  for (let y = 1; y < side - 1; y++) {
    for (let x = 1; x < side - 1; x++) {
      const i = y * side + x;
      const laplace = 4 * grey[i] - grey[i-1] - grey[i+1] - grey[i-side] - grey[i+side];
      if (Math.abs(laplace) > 16 && ++edges >= 24) return;
    }
  }
  return "Detallar aydın görünmür";
}

export async function inspectPhoto(file: File): Promise<PhotoCheck> {
  const url = URL.createObjectURL(file);
  const image = new Image();
  try {
    image.src = url;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = side;
    const ctx = canvas.getContext("2d");
    if (!ctx) return {};
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, side, side);
    ctx.drawImage(image, 0, 0, side, side);
    const { data } = ctx.getImageData(0, 0, side, side);
    const width = image.naturalWidth, height = image.naturalHeight;
    // Same rendered pixels with a different filename or metadata still count.
    const fingerprint = crypto.subtle
      ? Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", data.buffer))).join(".")
      : canvas.toDataURL("image/png");
    const identity = width + "x" + height + ":" + fingerprint;
    return { identity, warning: qualityWarning(width, height, data) };
  } catch {
    return { warning: "Şəkil açılmır. Başqa fayl seçin." };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function photoWarnings(checks: (PhotoCheck | undefined)[]) {
  const seen = new Set<string>();
  return checks.map(check => {
    if (!check?.identity) return check?.warning;
    if (seen.has(check.identity)) return "Bu şəkil təkrarlanır";
    seen.add(check.identity);
    return check.warning;
  });
}
