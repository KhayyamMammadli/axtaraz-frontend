import { AXTAR_API_BASE_URL } from "@/features/axtar-api";
import { toListings } from "@/features/listings/api";
import type { PhotoMatch } from "./search";

export const PHOTO_SEARCH_API_URL = `${AXTAR_API_BASE_URL}photo-search`;
export const photoTokenPattern = /^[a-f0-9]{32}$/;

export type PhotoSearchResult = { token: string; items: PhotoMatch[]; createdAt?: string };

// api answer of POST photo-search and GET photo-search/{token}
export async function parsePhotoSearch(payload: any): Promise<PhotoSearchResult | null> {
  const data = payload?.data;
  if (!data || typeof data.token !== "string" || !Array.isArray(data.data)) return null;
  const listings = await toListings(data.data);
  return {
    token: data.token,
    createdAt: data.created_at,
    items: listings.map((listing, index) => ({ ...listing, score: Number(data.data[index].score) || 0 })),
  };
}

/** The similarity the visitor can choose on /full-search?photo=… (percent) */
export const photoMatch = { min: 40, max: 100, default: 60 };
export const parsePhotoMatch = (value?: string) => {
  const number = Math.round(Number(value));
  return Number.isFinite(number) && value ? Math.min(photoMatch.max, Math.max(photoMatch.min, number)) : photoMatch.default;
};

/** null: not found / expired. keyword: words that must be in the ad too (api filters, Azerbaijani letters folded) */
export async function getPhotoSearch(token: string, keyword = ""): Promise<PhotoSearchResult | null> {
  if (!photoTokenPattern.test(token)) return null;
  const query = keyword.trim() ? `?${new URLSearchParams({ q: keyword.trim().slice(0, 100) })}` : "";
  const response = await fetch(`${PHOTO_SEARCH_API_URL}/${token}${query}`, { headers: { Accept: "application/json" }, cache: "no-store", signal: AbortSignal.timeout(15000) });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error("Axtarış nəticəsi yüklənmədi.");
  return parsePhotoSearch(await response.json());
}
