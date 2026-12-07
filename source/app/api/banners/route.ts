import { getBanners } from "@/features/banners/api";
import { isBannerDevice, isBannerPlacement } from "@/features/banners/types";

/** GET ?device=desktop|tablet|mobile&placements=home_feed,web_side_left: banners of the placements, random order, never cached */
export async function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  const device = query.get("device");
  const placements = Array.from(new Set((query.get("placements") || "").split(",").filter(isBannerPlacement)));
  if (!isBannerDevice(device) || !placements.length) return Response.json({ message: "Sorğu düzgün deyil." }, { status: 400 });
  try {
    return Response.json({ placements: await getBanners(device, placements) }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    /* No banners is not an error of the page */
    return Response.json({ placements: {} }, { headers: { "Cache-Control": "no-store" } });
  }
}
