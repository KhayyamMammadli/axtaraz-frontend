import { DEFAULT_VIDEO_SECONDS, videoLimitError, type VideoLimit } from "./video-duration";
import { accountJson, accountSignal } from "@/features/auth/account-scope";
import { checkVideoFile, maxChunkBytes, receivedChunk, type ChunkReceipt } from "./video-contract";
export { checkVideoFile, maxVideoBytes, videoAccept } from "./video-contract";

export type VideoInfo = {
  id: string;
  status: "uploading" | "processing" | "ready" | "failed";
  error?: string | null;
  duration?: number | null;
  url?: string | null;
  preview_url?: string | null;
  poster_url?: string | null;
  position?: number;
  autoplay?: boolean;
  autoplay_active?: boolean;
  size_full?: number | null;
  size_preview?: number | null;
};

export type VideoPhase = "uploading" | "processing";

export class VideoUploadError extends Error {}
class TemporaryServerError extends VideoUploadError {}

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
    const Failure = response.status >= 500 ? TemporaryServerError : VideoUploadError;
    throw new Failure(payload?.message || "Video serveri ilə əlaqə qurulmadı. Yenidən cəhd edin.");
  }
  if (!payload.data || typeof payload.data !== "object") throw new VideoUploadError("Video serverindən cavab alınmadı.");
  return payload.data as T;
}

/** One part with real progress (fetch can not report the progress of an upload) */
function sendChunk(url: string, bytes: Blob, onProgress: (loaded: number) => void, signal: AbortSignal): Promise<ChunkReceipt> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("POST", url);
    request.responseType = "json";
    request.upload.onprogress = event => { if (event.lengthComputable) onProgress(event.loaded); };
    request.onload = () => {
      if (request.status >= 500 || request.status === 408) reject(new Error("network"));
      else if (request.status >= 200 && request.status < 300 && request.response?.success === true) resolve(request.response.data);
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
  posterTime?: number;
  maxSeconds?: VideoLimit;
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
  const { signal, onProgress, browserDuration, maxSeconds = DEFAULT_VIDEO_SECONDS } = options;
  const problem = checkVideoFile(file);
  if (problem) throw new VideoUploadError(problem);
  if (browserDuration != null && browserDuration > maxSeconds) throw new VideoUploadError(videoLimitError(maxSeconds));
  const started = await call<{ id: string; chunk_size: number; max_seconds?: number; max_size?: number }>("/api/uploads/videos", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: file.name.slice(-255), size: file.size, poster_time: options.posterTime }),
    signal,
  });
  signal.throwIfAborted();
  if (typeof started?.id !== "string" || !/^[0-9a-f-]{36}$/i.test(started.id) || !Number.isSafeInteger(started.chunk_size) || started.chunk_size <= 0) {
    throw new VideoUploadError("Video yükləmə sessiyası təsdiqlənmədi.");
  }
  options.onStarted?.(started.id);

  if (started.chunk_size > maxChunkBytes || (started.max_size != null && file.size > started.max_size)) {
    throw new VideoUploadError("Video serverin qəbul etdiyi ölçüdən böyükdür. Daha kiçik video seçin.");
  }
  const serverLimit = started.max_seconds;
  const effectiveLimit = typeof serverLimit === "number" && Number.isFinite(serverLimit) && serverLimit > 0
    ? Math.min(serverLimit, maxSeconds) : maxSeconds;
  if (browserDuration != null && browserDuration > effectiveLimit) {
    throw new VideoUploadError(`Server hazırda ən çox ${effectiveLimit} saniyəlik video qəbul edir.`);
  }
  const chunkSize = started.chunk_size;
  const total = Math.ceil(file.size / chunkSize);
  for (let index = 0; index < total; index++) {
    const part = file.slice(index * chunkSize, Math.min(file.size, (index + 1) * chunkSize));
    for (let attempt = 1; ; attempt++) {
      try {
        signal.throwIfAborted();
        const receipt = await sendChunk(`/api/uploads/videos/${started.id}/chunks?index=${index}`, part, loaded => {
          onProgress(Math.min(99, Math.floor(((index * chunkSize + loaded) / file.size) * 100)), "uploading");
        }, signal);
        if (!receivedChunk(receipt, index + 1, index * chunkSize + part.size)) {
          throw new VideoUploadError("Video hissəsi tam qəbul edilmədi. Yenidən cəhd edin.");
        }
        break;
      } catch (error) {
        // A repeated index is safe on network errors. Validation errors are final.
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

  // A temporary network interruption must not discard a conversion already running on the server.
  let missedPolls = 0;
  for (let wait = 0; video.status === "processing" || video.status === "uploading"; wait++) {
    if (wait > 300) throw new VideoUploadError("Videonun emalı çox çəkdi. Bir az sonra yenidən yoxlayın.");
    await sleep(wait < 5 ? 1500 : 3000, signal);
    try {
      video = await call<VideoInfo>(`/api/uploads/videos/${started.id}`, { signal });
      missedPolls = 0;
    } catch (error) {
      signal.throwIfAborted();
      if (!(error instanceof TypeError || error instanceof TemporaryServerError) || ++missedPolls >= 4) throw error;
    }
  }
  signal.throwIfAborted();
  if (video.status === "failed") throw new VideoUploadError(video.error || "Video emal edilə bilmədi. Başqa video seçin.");
  verifiedVideo(video, started.id, browserDuration, effectiveLimit);
  return video.duration == null ? { ...video, duration: browserDuration } : video;
}

export function verifiedVideo(video: VideoInfo, expectedId: string, browserDuration?: number | null, maxSeconds: number = DEFAULT_VIDEO_SECONDS) {
  if (video?.status !== "ready" || video.id !== expectedId) throw new VideoUploadError("Videonun emalı təsdiqlənmədi.");
  const duration = video.duration ?? browserDuration;
  if (duration == null) throw new VideoUploadError("Video müddətini yoxlamaq mümkün olmadı. Başqa fayl seçin.");
  if ((browserDuration != null && browserDuration > maxSeconds) ||
      typeof duration !== "number" || !Number.isFinite(duration) || duration <= 0 || duration > maxSeconds) {
    throw new VideoUploadError(videoLimitError(maxSeconds));
  }
  return video;
}

export async function deleteVideo(id: string): Promise<void> {
  await fetch(`/api/uploads/videos/${encodeURIComponent(id)}`, { method: "DELETE", cache: "no-store" }).catch(() => undefined);
}

export function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
