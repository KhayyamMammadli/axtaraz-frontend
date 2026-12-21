import type { Listing } from "@/features/listings/data";
import { cropPixels, fullCrop, type Crop } from "./crop";
import { publicEndpoints } from "@/features/public-endpoints";

const maxSide = 1280;
const minScanMs = 1200;

export type PhotoMatch = Listing & { score: number };

// The selected part of the photo as a jpeg with the longest side of 1280 px. createImageBitmap applies the EXIF
// rotation of phone photos, so the server (and the CLIP model) gets the picture upright.
async function preparePhoto(file: File, crop: Crop): Promise<Blob> {
  const image = await createImageBitmap(file, { imageOrientation: "from-image" })
    .catch(() => { throw new Error("Şəkil oxunmadı. Başqa bir şəkil seç."); });
  try {
    const selection = cropPixels(crop, image.width, image.height);
    const scale = Math.min(1, maxSide / Math.max(selection.width, selection.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(selection.width * scale));
    canvas.height = Math.max(1, Math.round(selection.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Bu brauzerdə şəkil axtarışı açılmadı.");
    context.imageSmoothingQuality = "high";
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, selection.x, selection.y, selection.width, selection.height, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/jpeg", 0.88));
    if (!blob) throw new Error("Şəkil oxunmadı. Başqa bir şəkil seç.");
    return blob;
  } finally {
    image.close();
  }
}

function wait(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => { clearTimeout(timer); reject(signal.reason); }, { once: true });
  });
}

// Sends the photo, keeps the scan animation for at least 1.2 s and gives back the token of the saved search
export async function searchByPhoto(file: File, signal: AbortSignal, crop: Crop = fullCrop): Promise<string> {
  const request = (async () => {
    const body = new FormData();
    body.set("photo", await preparePhoto(file, crop), "photo.jpg");
    // The browser sends the photo straight to api.axtar.az POST /photo-search (it asks vision.axtar.az for the vector
    // and compares it with the ad photos): a visible XHR, the photo does not pass through the Next.js server.
    const response = await fetch(`${publicEndpoints().api}photo-search`, {
      method: "POST", body, signal, headers: { Accept: "application/json" },
    }).catch(error => {
      if (signal.aborted) throw error;
      throw new Error("Şəkil axtarışı hazırda işləmir. Yenidən cəhd et.");
    });
    if (!response.ok) {
      const error = await response.json().catch(() => null);
      throw new Error(response.status === 422 && error?.message ? error.message : "Şəkil axtarışı hazırda işləmir. Yenidən cəhd et.");
    }
    const payload: { data?: { token?: unknown } } = await response.json();
    const token = payload?.data?.token;
    if (typeof token !== "string" || !/^[a-f0-9]{32}$/.test(token)) throw new Error("Şəkil axtarışı işləmədi. Yenidən cəhd et.");
    return token;
  })();
  const [token] = await Promise.all([request, wait(minScanMs, signal)]);
  return token;
}
