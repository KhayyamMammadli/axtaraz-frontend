import { supportsPriceHistory } from "@/features/plus/tracking";
import { isJobCategory } from "@/features/search/price-range";
import { serviceTime } from "./service-time";

export type DiscountEvidence = {
  price_before?: number | string | null;
  price_drop_at?: string | null;
  discount_ends_at?: string | null;
  // The minimum excludes the new price. Both values must come from active listing history.
  lowest_price_30d?: number | string | null;
  price_before_since?: string | null;
};

const day = 86_400_000;

function stamp(value: unknown) {
  // Legacy SQL timestamps on the public feed are Baku local time.
  return serviceTime(typeof value === "string" && /^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/.test(value)
    ? value.replace(" ", "T") + "+04:00" : value);
}

function cents(value: unknown) {
  if (typeof value !== "number" && typeof value !== "string") return;
  if (!/^\d+(?:\.\d{1,2}0*)?$/.test(String(value))) return;
  const result = Math.round(Number(value) * 100);
  if (result > 0 && Number.isSafeInteger(result * 1000)) return result;
}

export function discountTerms(category?: string) {
  return supportsPriceHistory(category) ? 1 : 5;
}

// Older API rows only expose the previous price. Preserve the crossed-out
// amount without inventing a percentage, a campaign window or a price alert.
export function legacyPreviousPrice(evidence: DiscountEvidence, price: unknown, category: string, type: string) {
  if (type !== "offer" || isJobCategory(category) || evidence.price_drop_at != null ||
    evidence.price_before_since != null || evidence.lowest_price_30d != null || evidence.discount_ends_at != null) return;
  const previous = cents(evidence.price_before);
  const current = cents(price);
  if (current && previous && previous > current) return previous / 100;
}

export function verifiedDiscount(evidence: DiscountEvidence, price: unknown, category: string, type: string, now = Date.now()) {
  if (type !== "offer" || isJobCategory(category)) return;
  const current = cents(price);
  const previous = cents(evidence.price_before);
  const drop = stamp(evidence.price_drop_at);
  const since = stamp(evidence.price_before_since);
  const end = Math.min(drop + 7 * day, evidence.discount_ends_at == null ? Infinity : serviceTime(evidence.discount_ends_at));
  if (!current || !previous || !(since <= drop - 3 * day && drop <= now && now < end)) return;
  // A continuously active previous price spanning the entire window proves the minimum itself.
  const low = evidence.lowest_price_30d == null && since <= drop - 30 * day ? previous : cents(evidence.lowest_price_30d);
  if (!low || low > previous || (since <= drop - 30 * day && low !== previous)) return;
  const saved = low - current;
  if (saved < 100 || saved * 100 < low * discountTerms(category)) return;
  return {
    reference: low / 100, saved: saved / 100, priceDropAt: drop, campaignEnd: end,
    discountPercent: Math.floor(saved * 1000 / low) / 10,
  };
}
