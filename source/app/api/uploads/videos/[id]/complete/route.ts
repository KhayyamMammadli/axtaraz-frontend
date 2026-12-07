import { proxyVideo, videoIdPattern } from "@/features/uploads/video-proxy";

/** All parts are sent: the server checks the file and starts the conversion */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!videoIdPattern.test(id)) return Response.json({ message: "Video nömrəsi düzgün deyil." }, { status: 400 });
  return proxyVideo(request, { method: "POST", path: `uploads/videos/${id}/complete` });
}
