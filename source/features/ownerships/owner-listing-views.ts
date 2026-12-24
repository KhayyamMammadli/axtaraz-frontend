import type { Listing } from "../listings/data";
import { validCount } from "./profile-metrics-counts";

export type ViewRow = { id: number; title: string; views: number | null };
export type InventoryReference = { id: number; ownerId: number; title: string };
type AccountListing = Pick<Listing, "id" | "title" | "business" | "views" | "sellerType">;

// Use the whole business inventory, not the current search page or the account's top ads.
// A missing count is unknown. Never apportion an aggregate between individual ads.
export async function ownerListingViews(businessId: number, inventory: InventoryReference[], signal: AbortSignal) {
  const rows = new Map<number, ViewRow>();
  for (const row of inventory) {
    if (row.ownerId === businessId && Number.isSafeInteger(row.id) && row.id > 0) {
      rows.set(row.id, { id: row.id, title: row.title, views: null });
    }
  }
  let last = 1;
  for (let page = 1; page <= last; page++) {
    const response = await fetch("/api/my/ads?status=ACTIVE&page=" + page, { cache: "no-store", signal });
    if (!response.ok) throw new Error("Elanlar yüklənmədi.");
    const { success, data } = await response.json();
    const meta = data?.meta;
    if (!success || !Array.isArray(data?.items) || Number(meta?.current_page) !== page ||
        !Number.isSafeInteger(Number(meta.last_page)) || Number(meta.last_page) < page) {
      throw new Error("Elan məlumatları natamamdır.");
    }
    if (page === 1) last = Number(meta.last_page);
    for (const item of data.items as AccountListing[]) {
      const id = Number(item.id);
      if (!Number.isSafeInteger(id) || id < 1 || item.sellerType === "individual") continue;
      // Some account rows have no business label. In that case require a verified inventory ID.
      if (item.business ? item.business.id !== businessId : !rows.has(id)) continue;
      const previous = rows.get(id);
      const current = validCount(item.views);
      const views = previous?.views == null ? current : Math.max(previous.views, current ?? 0);
      rows.set(id, { id, title: item.title || previous?.title || "Elan №" + id, views });
    }
    if (!data.items.length && page < last) throw new Error("Elan məlumatları natamamdır.");
  }
  return [...rows.values()].sort((a, b) => (b.views ?? -1) - (a.views ?? -1) || b.id - a.id);
}
