import { proxyVideo, videoIdPattern } from "@/features/uploads/video-proxy";

type Context = { params: Promise<{ id: string }> };

async function handle(request: Request, { params }: Context) {
  const { id } = await params;
  if (!videoIdPattern.test(id)) return Response.json({ message: "Video nömrəsi düzgün deyil." }, { status: 400 });
  return proxyVideo(request, { method: request.method === "DELETE" ? "DELETE" : "GET", path: `uploads/videos/${id}` });
}

/** GET: status of the video (polled while it is converted); DELETE: removes an unused video */
export { handle as GET, handle as DELETE };
