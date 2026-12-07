import { proxyVideo, videoIdPattern } from "@/features/uploads/video-proxy";

/** One part of the video (raw bytes, <= 900 KB): ?index=0,1,2... in order */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const index = new URL(request.url).searchParams.get("index") ?? "";
  if (!videoIdPattern.test(id) || !/^\d{1,5}$/.test(index)) return Response.json({ message: "Videonun hissəsi düzgün deyil." }, { status: 400 });
  return proxyVideo(request, { method: "POST", path: `uploads/videos/${id}/chunks`, chunk: true, query: { index } });
}
