import { getPublicPlaces } from "@/features/listings/places-api";

export async function GET(_request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  const valid = (path.length === 1 && path[0] === "cities") || (path.length === 2 && path[0] === "subways" && /^[1-9]\d*$/.test(path[1]));
  if (!valid) return Response.json({ success: false, message: "Məkan sorğusu düzgün deyil." }, { status: 400 });
  try {
    return Response.json({ success: true, data: await getPublicPlaces(path.join("/")) });
  } catch {
    return Response.json({ success: false, message: "Məkanlar yüklənmədi. Yenidən cəhd edin." }, { status: 502 });
  }
}
