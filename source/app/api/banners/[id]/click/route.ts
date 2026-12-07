import { recordBannerClick } from "@/features/banners/api";
import { allow, clientKey, sameOrigin } from "@/features/banners/rate-limit";

/** POST: a visitor clicked the banner (panel: Banner stats) */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(request)) return Response.json({ success: false }, { status: 403 });
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1) return Response.json({ success: false }, { status: 400 });
  if (allow(`c:${clientKey(request)}`, 40)) await recordBannerClick(id).catch(() => undefined);
  return Response.json({ success: true });
}
