import { accountJson, accountSignal } from "@/features/auth/account-scope";

/** Video of an ad: sent in small parts, converted by the server (silent, 1 minute max), then ready to be attached */

export const maxVideoBytes = 100 * 1024 * 1024;
export const maxVideoSeconds = 60;
/** What a phone records and a browser plays */
export const videoAccept = "video/mp4,video/quicktime,video/webm,video/3gpp,.mp4,.m4v,.mov,.webm,.3gp";
const videoExtensions = ["mp4", "m4v", "mov", "webm", "3gp", "3gpp"];

export type VideoInfo = {
  id: string;
  status: "uploading" | "processing" | "ready" | "failed";
  error?: string | null;
  duration?: number | null;
  url?: string | null;
  preview_url?: string | null;
  poster_url?: string | null;
  autoplay?: boolean;
  autoplay_active?: boolean;
  size_full?: number | null;
  size_preview?: number | null;
};

export type VideoPhase = "uploading" | "processing";

export class VideoUploadError extends Error {}

export function checkVideoFile(file: File): string | null {
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (!videoExtensions.includes(extension) && !file.type.startsWith("video/")) {
    return "Yalnız telefonla çəkilən standart video formatları qəbul edilir: MP4, MOV, WebM, 3GP.";
  }
  if (file.size > maxVideoBytes) return "Video 100 MB-dan böyük ola bilməz.";
  if (file.size === 0) return "Video faylı boşdur.";
  return null;
}

/** The browser reads the length when it can play the file; a file it can not read is judged by the server */
export function readVideoDuration(file: File): Promise<number | null> {
  return new Promise(resolve => {
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    const finish = (value: number | null) => {
      clearTimeout(timeout);
      video.onerror = video.onloadedmetadata = null;
      URL.revokeObjectURL(url);
      video.removeAttribute("src");
      video.load();
      resolve(value);
    };
    video.preload = "metadata";
    video.onloadedmetadata = () => finish(Number.isFinite(video.duration) ? video.duration : null);
    video.onerror = () => finish(null);
    const timeout = setTimeout(() => finish(null), 8000);
    video.src = url;
  });
}

async function call<T>(url: string, init: RequestInit): Promise<T> {
  const { response, payload } = await accountJson(url, init);
  if (!response.ok || !payload || payload.success === false) {
    throw new VideoUploadError(payload?.message || "Video serveri ilə əlaqə qurulmadı. Yenidən cəhd edin.");
  }
  return payload.data as T;
}

/** One part with real progress (fetch can not report the progress of an upload) */
function sendChunk(url: string, bytes: Blob, onProgress: (loaded: number) => void, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("POST", url);
    request.responseType = "json";
    request.upload.onprogress = event => { if (event.lengthComputable) onProgress(event.loaded); };
    request.onload = () => {
      if (request.status >= 200 && request.status < 300 && request.response?.success !== false) resolve();
      else reject(new VideoUploadError(request.response?.message || "Videonun hissəsi göndərilmədi."));
    };
    request.onerror = () => reject(new Error("network"));
    request.ontimeout = () => reject(new Error("network"));
    request.timeout = 90_000;
    const abort = () => request.abort();
    signal.addEventListener("abort", abort, { once: true });
    request.onabort = () => reject(new DOMException("aborted", "AbortError"));
    request.onloadend = () => signal.removeEventListener("abort", abort);
    request.setRequestHeader("Content-Type", "application/octet-stream");
    request.send(bytes);
  });
}

const sleep = (ms: number, signal: AbortSignal) => new Promise<void>((resolve, reject) => {
  signal.throwIfAborted();
  const onAbort = () => { clearTimeout(timer); reject(new DOMException("aborted", "AbortError")); };
  const timer = setTimeout(() => {
    signal.removeEventListener("abort", onAbort);
    resolve();
  }, ms);
  signal.addEventListener("abort", onAbort, { once: true });
});

type VideoUploadOptions = {
  signal: AbortSignal;
  onProgress: (percent: number, phase: VideoPhase) => void;
  browserDuration?: number | null;
  onStarted?: (id: string) => void;
  onRetry?: (part: number, remaining: number) => void;
};

/**
 * Uploads the video and waits until the server finished converting it.
 * `onProgress(percent, phase)`: percent of the upload while "uploading"; "processing" has no percent.
 * `onStarted(id)` gives the id as soon as the upload begins (to delete an unfinished upload on cancel).
 */
export async function uploadVideo(file: File, options: VideoUploadOptions): Promise<VideoInfo> {
  const account = accountSignal();
  const { signal } = options;
  signal.throwIfAborted();
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal.addEventListener("abort", abort, { once: true });
  account.addEventListener("abort", abort, { once: true });
  try {
    return await uploadParts(file, { ...options, signal: controller.signal });
  } finally {
    signal.removeEventListener("abort", abort);
    account.removeEventListener("abort", abort);
  }
}

async function uploadParts(file: File, options: VideoUploadOptions): Promise<VideoInfo> {
  const { signal, onProgress } = options;
  const started = await call<{ id: string; chunk_size: number }>("/api/uploads/videos", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: file.name, size: file.size }),
    signal,
  });
  signal.throwIfAborted();
  if (typeof started?.id !== "string" || !/^[0-9a-f-]{36}$/i.test(started.id) || !Number.isSafeInteger(started.chunk_size) || started.chunk_size <= 0) {
    throw new VideoUploadError("Video yükləmə sessiyası təsdiqlənmədi.");
  }
  options.onStarted?.(started.id);

  const chunkSize = started.chunk_size;
  const total = Math.ceil(file.size / chunkSize);
  for (let index = 0; index < total; index++) {
    const part = file.slice(index * chunkSize, Math.min(file.size, (index + 1) * chunkSize));
    for (let attempt = 1; ; attempt++) {
      try {
        signal.throwIfAborted();
        await sendChunk(`/api/uploads/videos/${started.id}/chunks?index=${index}`, part, loaded => {
          onProgress(Math.min(99, Math.floor(((index * chunkSize + loaded) / file.size) * 100)), "uploading");
        }, signal);
        break;
      } catch (error) {
        // A part which did not arrive is sent again (the server accepts a repeated part once); an answer from the server is final
        if (error instanceof VideoUploadError || (error instanceof DOMException && error.name === "AbortError") || attempt >= 4) {
          throw error instanceof Error && error.message === "network" ? new VideoUploadError("Bağlantı kəsildi. Videonu yenidən yükləyin.") : error;
        }
        options.onRetry?.(index + 1, 4 - attempt);
        await sleep(800 * attempt, signal);
      }
    }
  }
  signal.throwIfAborted();
  onProgress(100, "uploading");

  let video = await call<VideoInfo>(`/api/uploads/videos/${started.id}/complete`, { method: "POST", signal });
  signal.throwIfAborted();
  onProgress(100, "processing");

  // The server converts the video in the background: ask for the result until it is ready
  for (let wait = 0; video.status === "processing" || video.status === "uploading"; wait++) {
    if (wait > 300) throw new VideoUploadError("Videonun emalı çox çəkdi. Bir az sonra yenidən yoxlayın.");
    await sleep(wait < 5 ? 1500 : 3000, signal);
    video = await call<VideoInfo>(`/api/uploads/videos/${started.id}`, { signal });
  }
  signal.throwIfAborted();
  if (video.status === "failed") throw new VideoUploadError(video.error || "Video emal edilə bilmədi. Başqa video seçin.");
  return verifiedVideo(video, started.id, options.browserDuration);
}

export function verifiedVideo(video: VideoInfo, expectedId: string, browserDuration?: number | null) {
  if (video?.status !== "ready" || video.id !== expectedId) throw new VideoUploadError("Videonun emalı təsdiqlənmədi.");
  const duration = video.duration ?? browserDuration;
  if (duration == null) throw new VideoUploadError("Video müddətini yoxlamaq mümkün olmadı. Başqa fayl seçin.");
  if ((browserDuration != null && browserDuration > maxVideoSeconds) ||
      typeof duration !== "number" || !Number.isFinite(duration) || duration <= 0 || duration > maxVideoSeconds) {
    throw new VideoUploadError("Videonun müddəti düzgün deyil və ya 1 dəqiqədən çoxdur.");
  }
  return video;
}

export async function deleteVideo(id: string): Promise<void> {
  await fetch(`/api/uploads/videos/${encodeURIComponent(id)}`, { method: "DELETE", cache: "no-store" }).catch(() => undefined);
}

export async function setVideoAutoplay(listingId: number | string, autoplay: boolean): Promise<VideoInfo> {
  return call<VideoInfo>(`/api/my/ads/${listingId}/video-autoplay`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ autoplay }),
  });
}

export function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
