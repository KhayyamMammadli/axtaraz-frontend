export class PhotoError extends Error {}

type Direction = -1 | 1;
type Source = { original: File; turns: number };

// Render each turn from the original. Four quarter-turns return the exact input file.
const sources = new WeakMap<File, Source>();

export async function rotatePhoto(file: File, direction: Direction, maxBytes: number, minBytes = 0) {
  const { original, turns } = sources.get(file) ?? { original: file, turns: 0 };
  const next = (turns + direction + 4) % 4;
  if (!next) return original;
  const bitmap = await createImageBitmap(original);
  const canvas = document.createElement("canvas");
  try {
    if (bitmap.width * bitmap.height > 32_000_000) throw new PhotoError("Şəklin ölçüləri çox böyükdür.");
    canvas.width = next % 2 ? bitmap.height : bitmap.width;
    canvas.height = next % 2 ? bitmap.width : bitmap.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new PhotoError("Şəkli bu brauzerdə çevirmək mümkün olmadı.");
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate(next * Math.PI / 2);
    ctx.drawImage(bitmap, -bitmap.width / 2, -bitmap.height / 2);
    for (const quality of original.type === "image/jpeg" ? [.95, .88, .8] : [1]) {
      const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, original.type, quality));
      if (!blob || blob.type !== original.type || blob.size < minBytes || blob.size > maxBytes) continue;
      const rotated = new File([blob], original.name, { type: original.type });
      sources.set(rotated, { original, turns: next });
      return rotated;
    }
    throw new PhotoError("Çevrilmiş şəkil ölçü tələbinə uyğun gəlmir. Əvvəlki şəkil saxlanıldı.");
  } finally {
    bitmap.close();
    canvas.width = canvas.height = 0;
  }
}
