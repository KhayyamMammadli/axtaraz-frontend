import { recordFeedView } from "@/features/home/feed-api";
import { ensureVisitor } from "@/features/home/visitor";

/** POST { product_id }: called by the ad page, feeds the "Tövsiyə edilənlər" tab */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const productId = Number(body?.product_id);
  if (!Number.isInteger(productId) || productId < 1) return Response.json({ success: false }, { status: 400 });
  try {
    await recordFeedView(await ensureVisitor(), productId);
  } catch {
    return Response.json({ success: false }, { status: 502 });
  }
  return Response.json({ success: true });
}
