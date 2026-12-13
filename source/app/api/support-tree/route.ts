import { AXTAR_API_BASE_URL } from "@/features/axtar-api";

const headers = { "Cache-Control": "no-store" };

/** GET: options of the support button (panel "Support tree"), the same for guests and signed customers */
export async function GET() {
  try {
    const upstream = await fetch(`${AXTAR_API_BASE_URL}support/tree`, { headers: { Accept: "application/json" }, cache: "no-store", signal: AbortSignal.timeout(12000) });
    const payload = await upstream.json();
    if (!upstream.ok || payload.success === false) throw new Error("Invalid response");
    // An empty tree comes without `data`
    return Response.json({ success: true, data: Array.isArray(payload.data) ? payload.data : [] }, { headers });
  } catch {
    return Response.json({ message: "Dəstək seçimləri yüklənmədi." }, { status: 502, headers });
  }
}
