import { isListingLevel, type ListingLevel } from "./listing-level";

// The create endpoint confirms acceptance but does not return the new ad ID.
// An intent is only a reminder, never a payment request or an entitlement.
export type PromotionIntent = { key: string; title: string; level: ListingLevel; created: number };
const lifetime = 30 * 24 * 60 * 60 * 1000;
const storageKey = (owner: number) => "axtar:promotion-intents:" + owner;

export function readIntents(owner: number, now = Date.now()): PromotionIntent[] {
  try {
    const entries: unknown = JSON.parse(localStorage.getItem(storageKey(owner)) || "[]");
    if (!Array.isArray(entries)) return [];
    return entries.filter(entry => typeof entry?.key === "string" && typeof entry.title === "string" &&
      isListingLevel(entry.level) && Number.isFinite(entry.created) && entry.created <= now && now - entry.created < lifetime);
  } catch { return []; }
}

export function updateIntent(owner: number, key: string, choice?: Omit<PromotionIntent, "key" | "created">) {
  const next = readIntents(owner).filter(entry => entry.key !== key);
  if (choice) next.unshift({ key, ...choice, created: Date.now() });
  try {
    if (next.length) localStorage.setItem(storageKey(owner), JSON.stringify(next));
    else localStorage.removeItem(storageKey(owner));
    return true;
  } catch { return false; }
}
