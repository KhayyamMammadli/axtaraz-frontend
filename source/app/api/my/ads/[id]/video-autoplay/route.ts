import { proxyVideo } from "@/features/uploads/video-proxy";
import { validListingId } from "@/features/listings/edit-api";

/** Allow / forbid the autoplay of the video in the lists: approved at once, the ad is not sent to the admin */
export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!validListingId(id)) return Response.json({ message: "Elan nömrəsi düzgün deyil." }, { status: 400 });
  return proxyVideo(request, { method: "PUT", path: `my/products/${id}/video-autoplay`, json: true });
}
