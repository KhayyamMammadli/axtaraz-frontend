import type { Listing } from "@/features/listings/data";

type SavedAt = Record<string, number>;

export function savedTimes(ids: readonly (number | string)[], previous: SavedAt, now: number): SavedAt {
  const result: SavedAt = {};
  for (const id of ids) {
    const first = previous?.[id];
    result[id] = Number.isSafeInteger(first) && first > 0 && first <= now ? first : now;
  }
  return result;
}

export function newDeals(items: Listing[], saved: SavedAt, now: number) {
  return items.filter(item => item.oldPrice && item.priceDropAt && item.campaignEnd &&
    saved[item.id] > 0 && saved[item.id] < item.priceDropAt && item.priceDropAt <= now && item.campaignEnd > now);
}

const key = (owner?: number) => "axtar.saved-since.v1." + (owner ?? "guest");

export function readSavedAt(owner?: number): SavedAt {
  try { return JSON.parse(localStorage.getItem(key(owner)) || "{}") ?? {}; }
  catch { return {}; }
}

// Existing favorites have no saved timestamp in the public response. Start at
// first observation on this device and discard the timestamp on removal.
export function observeFavorites(ids: readonly (number | string)[], owner?: number) {
  try {
    const data = savedTimes(ids, readSavedAt(owner), Date.now());
    localStorage.setItem(key(owner), JSON.stringify(data));
  } catch { /* Saving listings must still work if storage is unavailable. */ }
}
