import { verifiedDiscount } from "@/features/listings/discount";
import type { FrontendListing } from "./frontend-inventory";
import { localSamplesEnabled } from "./sample-access";

export const trialSlug = "sample-65-2";

// A browser can change only this development fixture. Never mutate the
// shared sample catalog or take a public listing's price from the browser.
export function trialPrice(item: FrontendListing, at: number, now: number): FrontendListing {
  if (item.slug !== trialSlug || !Number.isSafeInteger(at) || at < now - 7 * 86400000 || at > now) return item;
  const price = 344;
  const deal = verifiedDiscount({
    price_before: item.priceAmount, lowest_price_30d: item.priceAmount,
    price_before_since: new Date(at - 10 * 86400000).toISOString(),
    price_drop_at: new Date(at).toISOString(),
  }, price, item.categoryId, "offer", now);
  if (!deal) return item;
  return {
    ...item, priceAmount: price, price: price + " ₼", oldPrice: deal.reference + " ₼",
    discountPercent: deal.discountPercent, savings: deal.saved + " ₼",
    priceDropAt: deal.priceDropAt, campaignEnd: deal.campaignEnd,
  };
}

export async function withTrialPrice(items: FrontendListing[]) {
  if (!localSamplesEnabled() || !process.env.NEXT_RUNTIME || !items.some(item => item.slug === trialSlug)) return items;
  const { cookies } = await import("next/headers");
  const at = Number((await cookies()).get("axtar_local_drop")?.value);
  if (!at) return items;
  const now = Date.now();
  return items.map(row => trialPrice(row, at, now));
}
