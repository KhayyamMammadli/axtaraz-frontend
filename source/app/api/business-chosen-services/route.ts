import { AXTAR_API_BASE_URL } from "@/features/axtar-api";

const headers = { "Cache-Control": "no-store" };

/** Periods of the chosen level of a business (e.g. 30 / 90 days) with their prices and the payment notice: { title, options } */
export async function GET() {
  try {
    const upstream = await fetch(`${AXTAR_API_BASE_URL}payments/business-chosen-services`, { headers: { Accept: "application/json" }, cache: "no-store", signal: AbortSignal.timeout(12000) });
    const payload = await upstream.json();
    if (!upstream.ok || payload.success === false || !Array.isArray(payload.data?.options)) throw new Error("Invalid response");
    return Response.json({ success: true, data: payload.data }, { headers });
  } catch {
    return Response.json({ message: "Xidmətlər yüklənmədi. Yenidən cəhd edin." }, { status: 502, headers });
  }
}
