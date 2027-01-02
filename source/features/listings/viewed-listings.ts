import { isJobCategory } from "@/features/search/price-range";
import type { Listing } from "./data";

export const viewedLifetime = 24 * 60 * 60 * 1000;
type Entry = { at: number; price?: number };
export type ViewedListings = ReadonlyMap<string, Entry>;
type Item = Pick<Listing, "id" | "priceAmount" | "adType" | "categoryId" | "priceDropAt">;

export function readViews(raw: string | null, now: number): ViewedListings {
  const entries = new Map<string, Entry>();
  if (!raw) return entries;
  let rows: unknown;
  try { rows = JSON.parse(raw); } catch { return entries; }
  if (!Array.isArray(rows)) return entries;
  for (const row of rows) {
    if (!Array.isArray(row)) continue;
    const [id, at, price] = row;
    if (typeof id !== "string" || !id || !Number.isSafeInteger(at) || at <= 0 || at > now || now - at >= viewedLifetime) continue;
    entries.set(id, { at, price: Number.isFinite(price) && price > 0 ? price : undefined });
  }
  return entries;
}

export function writeViews(views: ViewedListings) {
  return JSON.stringify(Array.from(views, ([id, { at, price }]) => [id, at, price]));
}

export function viewState(views: ViewedListings, listing: Item) {
  const last = views.get(listing.id);
  if (!last) return;
  const price = listing.priceAmount;
  if (!isJobCategory(listing.categoryId) && (!listing.adType || listing.adType === "offer") && price && price > 0 &&
    (last.price ? price < last.price : listing.priceDropAt && listing.priceDropAt > last.at)) return "reduced";
  return "seen";
}

/** Reloads and repeated opens in the same window do not prolong the badge. */
export function addView(views: ViewedListings, listing: Item, now: number): ViewedListings {
  const last = views.get(listing.id);
  const price = listing.priceAmount && listing.priceAmount > 0 ? listing.priceAmount : undefined;
  const current = last && now >= last.at && now - last.at < viewedLifetime;
  if (current && (!price || price === last.price)) return views;
  return new Map(views).set(listing.id, { at: current ? last.at : now, price });
}
