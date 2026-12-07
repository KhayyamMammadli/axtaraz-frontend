import { proxyVideo } from "@/features/uploads/video-proxy";

/** Starts a video upload: {name, size} => {id, chunk_size, max_size, max_seconds} */
export function POST(request: Request) {
  return proxyVideo(request, { method: "POST", path: "uploads/videos", json: true });
}
