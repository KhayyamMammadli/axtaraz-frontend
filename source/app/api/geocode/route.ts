type Result = { id: string; title: string; latitude: number; longitude: number };
const cache = new Map<string, { expires: number; data: Result[] }>();
let busy = false;
let lastRequest = 0;
export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q")?.trim() || "";
  if (query.length < 3 || query.length > 200) return Response.json({ message: "Ən azı 3 simvol yazın." }, { status: 400 });
  const key = query.toLocaleLowerCase("az");
  const existing = cache.get(key);
  if (existing && existing.expires > Date.now()) return Response.json({ data: existing.data });
  if (busy || Date.now() - lastRequest < 1100) return Response.json({ message: "Bir az sonra yenidən axtarın." }, { status: 429 });
  busy = true; lastRequest = Date.now();
  try {
    const endpoint = new URL(process.env.GEOCODING_SEARCH_URL || "https://nominatim.openstreetmap.org/search");
    endpoint.search = new URLSearchParams({ q: query, format: "jsonv2", countrycodes: "az", limit: "5", "accept-language": "az" }).toString();
    const response = await fetch(endpoint, { headers: { Accept: "application/json", "User-Agent": "Axtar.az/1.0 (https://axtar.az)" }, signal: AbortSignal.timeout(12000), cache: "no-store" });
    if (!response.ok) throw new Error("Geocoder failed");
    const payload = await response.json();
    if (!Array.isArray(payload)) throw new Error("Invalid geocoder response");
    const data: Result[] = payload.map(item => ({ id: String(item.place_id), title: item.display_name, latitude: Number(item.lat), longitude: Number(item.lon) })).filter(item => typeof item.title === "string" && Number.isFinite(item.latitude) && Math.abs(item.latitude) <= 90 && Number.isFinite(item.longitude) && Math.abs(item.longitude) <= 180);
    if (cache.size >= 500) cache.delete(cache.keys().next().value!);
    cache.set(key, { expires: Date.now() + 86400000, data });
    return Response.json({ data });
  } catch { return Response.json({ message: "Ünvan axtarışı alınmadı. Yenidən cəhd edin." }, { status: 502 }); }
  finally { busy = false; }
}
