import { getListingCatalog } from "@/features/listings/catalog-api";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return Response.json({ success: true, data: await getListingCatalog() }, { headers: { "Cache-Control": "no-cache" } });
  } catch {
    return Response.json({ message: "Kateqoriyalar yüklənmədi." }, { status: 502 });
  }
}
