// Contract of ProductVideo/VideoUploadService. The server chooses the actual chunk size.
export const maxVideoBytes = 100 * 1024 * 1024;
export const maxChunkBytes = 900 * 1024;
const extensions = ["mp4", "m4v", "mov", "webm", "3gp", "3gpp"];
export const videoAccept = [
  "video/mp4", "video/quicktime", "video/webm", "video/3gpp",
  ...extensions.map(ext => "." + ext),
].join(",");

function supportedName(name: string) {
  return extensions.some(ext => name.toLowerCase().endsWith("." + ext));
}

export function isVideoCandidate(file: File) {
  return file.type.startsWith("video/") || supportedName(file.name);
}

export function checkVideoFile(file: File): string | null {
  if (!supportedName(file.name)) return "MP4, M4V, MOV, WebM, 3GP və ya 3GPP formatında video seçin.";
  if (file.size === 0) return "Video faylı boşdur.";
  if (file.size <= maxVideoBytes) return null;
  const limit = maxVideoBytes / (1024 * 1024);
  const size = Math.round(file.size / (1024 * 1024) * 10) / 10;
  const reason = size > limit ? `Video ${String(size).replace(".", ",")} MB-dır.` : `Video ${limit} MB-dan böyükdür.`;
  return `${reason} ${limit} MB-a qədər video seçin.`;
}

export type ChunkReceipt = { status: string; received_size: number; received_chunks: number };

export function receivedChunk(receipt: ChunkReceipt | null, count: number, end: number) {
  return receipt?.status === "uploading" && receipt.received_chunks === count && receipt.received_size === end;
}
