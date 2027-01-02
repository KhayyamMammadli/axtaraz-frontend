import { selectedServices, isPromotionDays, type PromotionChoice, type PromotionDays } from "./promotion-tariffs";

// An intent is only a reminder, never a payment request or an entitlement.
export type PromotionIntent = { key: string; title: string; productId?: number; businessId?: number | null; level: PromotionChoice; days?: PromotionDays; created: number };
export function matchesReminder(intent: PromotionIntent, listing: { id?: string | number; business?: { id: number }; sellerType?: string }) {
  if (intent.productId !== undefined && String(intent.productId) !== String(listing.id)) return false;
  if (intent.businessId === undefined) return true;
  if (intent.businessId === null) return !listing.business && listing.sellerType !== "business";
  return listing.business?.id === intent.businessId;
}

const lifetime = 30 * 24 * 60 * 60 * 1000;
const storageKey = (owner: number) => "axtar:promotion-intents:" + owner;

export function readIntents(owner: number, now = Date.now()): PromotionIntent[] {
  try {
    const entries: unknown = JSON.parse(localStorage.getItem(storageKey(owner)) || "[]");
    if (!Array.isArray(entries)) return [];
    return entries.filter(entry => typeof entry?.key === "string" && typeof entry.title === "string" &&
      (entry.productId === undefined || (Number.isSafeInteger(entry.productId) && entry.productId > 0)) && selectedServices(entry.level).length > 0 && (entry.days === undefined || isPromotionDays(entry.days)) && Number.isFinite(entry.created) && entry.created <= now && now - entry.created < lifetime);
  } catch { return []; }
}

export function updateIntent(owner: number, key: string, choice?: Omit<PromotionIntent, "key" | "created">) {
  const next = readIntents(owner).filter(entry => entry.key !== key);
  if (choice) next.unshift({ key, ...choice, created: Date.now() });
  try {
    if (next.length) localStorage.setItem(storageKey(owner), JSON.stringify(next));
    else localStorage.removeItem(storageKey(owner));
    if (typeof window !== "undefined") window.dispatchEvent(new Event("axtar:promotion-change"));
    return true;
  } catch { return false; }
}

export function clearPaidIntent(owner: number, receipt: {status: string; purpose: string; item_id?: number; keyword: string; promotion_plan?: { items?: { type: string }[] } | null }) {
  if (receipt.status !== "paid" || receipt.purpose !== "announcement_service" || !receipt.item_id) return;
  for (const intent of readIntents(owner)) {
    const paid = selectedServices(receipt.promotion_plan?.items?.map(line => line.type) ?? receipt.keyword);
    if (intent.productId === receipt.item_id && selectedServices(intent.level).join() === paid.join()) {
      updateIntent(owner, intent.key);
    }
  }
}
