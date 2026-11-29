import type { Listing } from "@/features/listings/data";
import type { HomeProducts } from "@/features/home/products-api";
import { cropPixels, fullCrop, isFullCrop, type Crop } from "./crop";

const resolution = 24;
const candidatesPerPage = 25;
const maxResults = 12;

function describe(pixels: Uint8ClampedArray) {
  const gray = new Float32Array(resolution * resolution);
  const colors = new Float32Array(pixels.length * 3 / 4);
  for (let i = 0; i < gray.length; i++) {
    const offset = i * 4;
    const r = pixels[offset], g = pixels[offset + 1], b = pixels[offset + 2];
    gray[i] = (r * 0.299 + g * 0.587 + b * 0.114) / 255;
    colors.set([r / 255, g / 255, b / 255], i * 3);
  }
  return { colors, gray };
}

type Descriptor = ReturnType<typeof describe>;

async function fingerprint(blob: Blob, crop: Crop = fullCrop): Promise<Descriptor> {
  const image = await (isFullCrop(crop)
    ? createImageBitmap(blob, { resizeWidth: resolution, resizeHeight: resolution, resizeQuality: "high" })
    : createImageBitmap(blob));
  try {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = resolution;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Bu brauzerdə şəkil axtarışı açılmadı.");
    context.fillStyle = "#fff";
    context.fillRect(0, 0, resolution, resolution);
    const selection = cropPixels(crop, image.width, image.height);
    context.drawImage(image, selection.x, selection.y, selection.width, selection.height, 0, 0, resolution, resolution);
    return describe(context.getImageData(0, 0, resolution, resolution).data);
  } finally {
    image.close();
  }
}

function distance(a: Descriptor, b: Descriptor) {
  let colorDifference = 0;
  for (let i = 0; i < a.colors.length; i++) colorDifference += Math.abs(a.colors[i] - b.colors[i]);

  let edgeDifference = 0;
  let edges = 0;
  for (let i = 0; i < a.gray.length; i++) {
    for (const offset of [i % resolution ? 1 : 0, i >= resolution ? resolution : 0]) {
      if (!offset) continue;
      const aEdge = a.gray[i] - a.gray[i - offset];
      const bEdge = b.gray[i] - b.gray[i - offset];
      edgeDifference += Math.min(1, Math.abs(aEdge - bEdge) * 3);
      edges++;
    }
  }
  return colorDifference / a.colors.length * 0.7 + edgeDifference / edges * 0.3;
}

function thumbnailPath(source: string) {
  try {
    const image = new URL(source);
    if (image.origin !== "https://storage.axtar.az" || !image.pathname.startsWith("/uploads/products/")) return;
    return image.pathname.replace(/^\/uploads\/products\/(?:middle|full)\//, "/uploads/products/min/");
  } catch {
    return;
  }
}

export async function findSimilarListings(file: File, signal: AbortSignal, crop: Crop = fullCrop): Promise<Listing[]> {
  const sample = await fingerprint(file, crop).catch(() => { throw new Error("Şəkil oxunmadı. Başqa bir şəkil seç."); });
  const thumbnails = new Map<string, Promise<Descriptor | undefined>>();
  const ranked: { listing: Listing; score: number }[] = [];

  function candidate(path: string) {
    const cached = thumbnails.get(path);
    if (cached) return cached;
    const query = new URLSearchParams({ path });
    const promise = fetch(`/api/image-search/thumbnail?${query}`, { signal })
      .then(async response => response.ok ? fingerprint(await response.blob()) : undefined)
      .catch(() => undefined);
    thumbnails.set(path, promise);
    return promise;
  }

  let offset = 0;
  let total: number;
  do {
    signal.throwIfAborted();
    const response = await fetch(`/api/home-products?offset=${offset}&limit=${candidatesPerPage}`, { signal });
    if (!response.ok) throw new Error("Elanlar yüklənmədi. Yenidən cəhd et.");
    const page: HomeProducts = await response.json();
    total = page.total;

    for (let start = 0; start < page.items.length; start += 8) {
      signal.throwIfAborted();
      await Promise.all(page.items.slice(start, start + 8).map(async listing => {
        const path = thumbnailPath(listing.image);
        if (!path) return;
        const descriptor = await candidate(path);
        if (descriptor) ranked.push({ listing, score: distance(sample, descriptor) });
      }));
    }
    if (page.nextOffset <= offset) break;
    offset = page.nextOffset;
  } while (offset < total);

  signal.throwIfAborted();
  if (!ranked.length && thumbnails.size) throw new Error("Elan şəkilləri yüklənmədi. Yenidən cəhd et.");
  return ranked
    .filter(result => result.score <= 0.27)
    .sort((a, b) => a.score - b.score)
    .slice(0, maxResults)
    .map(result => result.listing);
}
