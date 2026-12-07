import { recordBannerViews } from "@/features/banners/api";
import { allow, clientKey, sameOrigin } from "@/features/banners/rate-limit";

/** POST { ids: number[] }: banners that entered the visitor's screen (panel: Banner stats) */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ success: false }, { status: 403 });
  const body = await request.json().catch(() => null);
  const ids: number[] = Array.isArray(body?.ids) ? Array.from(new Set<number>(body.ids.map(Number).filter((id: number) => Number.isInteger(id) && id > 0))).slice(0, 30) : [];
  if (!ids.length) return Response.json({ success: false }, { status: 400 });
  if (allow(`v:${clientKey(request)}`, 120)) await recordBannerViews(ids).catch(() => undefined);
  return Response.json({ success: true });
}
