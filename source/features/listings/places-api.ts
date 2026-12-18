import { AXTAR_API_BASE_URL } from "@/features/axtar-api";

type Place = { id: number; title: string; country_id?: number; city_id?: number };

export async function getPublicPlaces(path: string, timeout = 12000): Promise<Place[]> {
  const response = await fetch(`${AXTAR_API_BASE_URL}places/${path}`, {
    headers: { Accept: "application/json" },
    next: { revalidate: 3600 },
    signal: AbortSignal.timeout(timeout),
  });
  if (!response.ok) throw new Error("Places request failed");
  const payload = await response.json();
  if (payload.success !== true || !Array.isArray(payload.data) || !payload.data.every((item: Place) =>
    item && Number.isInteger(item.id) && item.id > 0 && typeof item.title === "string" && item.title.trim()
  )) throw new Error("Invalid places response");
  return payload.data;
}
