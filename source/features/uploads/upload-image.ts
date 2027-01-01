import { accountJson, accountSignal } from "@/features/auth/account-scope";
import { isImageFileName, maxTempUploadBytes, minTempImageBytes } from "./image-file-name";

export async function prepareImage(file: File): Promise<File> {
  if (file.size <= maxTempUploadBytes) return file;

  try {
    const bitmap = await createImageBitmap(file);
    try {
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Canvas unavailable");
      let scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
      for (let attempt = 0; attempt < 7; attempt++, scale *= 0.75) {
        canvas.width = Math.max(1, Math.round(bitmap.width * scale));
        canvas.height = Math.max(1, Math.round(bitmap.height * scale));
        context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        const result = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, file.type, 0.85));
        if (result && result.type === file.type && result.size >= minTempImageBytes && result.size <= maxTempUploadBytes) {
          return new File([result], file.name, { type: file.type });
        }
      }
    } finally {
      bitmap.close();
    }
  } catch {
    // Use the same actionable error for invalid images and unavailable decoding.
  }
  throw new Error("Şəkli yükləmə ölçüsünə salmaq mümkün olmadı. Daha kiçik JPG və ya PNG seçin.");
}

export async function uploadImage(traceId: string, file: File, signal?: AbortSignal): Promise<string> {
  const account = accountSignal();
  signal?.throwIfAborted();
  const image = await prepareImage(file);
  const body = new FormData();
  body.append("filex", image, image.name);
  const { response, payload } = await accountJson(`/api/uploads/traces/${encodeURIComponent(traceId)}/files`, { method: "POST", body, signal }, account);
  if (!response.ok || payload?.success !== true) throw new Error(payload?.message || "Şəkil yüklənmədi.");
  const name = payload.data?.file_name;
  if (!isImageFileName(name)) throw new Error("Şəklin fayl adı alınmadı.");
  return name;
}
