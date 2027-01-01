import { normalizeCatalogText } from "@/features/search/catalog-option-matching";
import { getElectronicsFilterFields } from "@/features/search/electronics-filters";
import { describedDelivery } from "@/features/search/listing-delivery";
import { isJobCategory } from "@/features/search/price-range";
import type { ListingProduct } from "./api";
import type { ProductSpec } from "./product-detail-specs";

type Pricing = {
  id: number;
  slug: string;
  current: unknown;
  before: unknown;
  categoryId: string;
  adType: string;
};

export function matchingPriceRow(price: Pricing, rows?: readonly ListingProduct[] | null) {
  // Some detail responses omit price_before. Only use a row for the same
  // active offer at exactly the same current price.
  return rows?.find(row => row.id === price.id && row.id_slug === price.slug
    && row.ad_type === "offer" && row.status === "active" && Number(row.price) === Number(price.current));
}

export function previousPrice(price: Pricing, rows?: readonly ListingProduct[] | null) {
  if (price.adType !== "offer" || isJobCategory(price.categoryId)) return;
  const current = Number(price.current);
  if (!Number.isFinite(current) || current <= 0) return;
  const before = price.before ?? matchingPriceRow(price, rows)?.price_before;
  if (typeof before !== "number" && typeof before !== "string") return;
  const amount = Number(before);
  if (Number.isFinite(amount) && amount > current) return amount;
}

export function memberSince(value: unknown) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}/.test(value)) return;
  const date = new Date(value);
  if (!Number.isFinite(date.valueOf()) || date.valueOf() > Date.now()) return;
  return new Intl.DateTimeFormat("az-AZ", { month: "long", year: "numeric", timeZone: "Asia/Baku" }).format(date);
}

function warranty(text: string) {
  if (/\b(?:zemanet(?:i)? (?:yoxdur|bitib|verilmir|daxil deyil)|zemanetsiz)\b/.test(text)) return "Yoxdur";
  const duration = text.match(/\b([1-9]\d?) (ay|il) zemanet(?:i)?(?: (?:var|verilir|qalib))?(?=\s*[.,!;]|$)/);
  if (duration) return duration[1] + " " + duration[2];
  if (/\bzemanet(?:i)? (?:var|verilir|qalib)(?=\s*[.,!;]|$)/.test(text)) return "Var";
}

// Reuse category-specific readers for explicit information in older ads.
// Never infer a warranty, hardware configuration or condition from the model.
export function productFacts(category: string, title: string, description: string, specs: ProductSpec[], adType: string) {
  const facts = [...specs];
  if (adType !== "offer" || isJobCategory(category)) return facts;
  const add = (label: string, value?: string) => {
    if (value && !facts.some(fact => normalizeCatalogText(fact.label) === normalizeCatalogText(label))) {
      facts.push({ label, value });
    }
  };
  const evidence = { title: normalizeCatalogText(title), description: normalizeCatalogText(description), item: { title, description } };
  const fields = getElectronicsFilterFields(category);
  for (const field of fields) {
    if (field.id === "el_delivery" || field.id === "el_operator") continue;
    const values = field.read(evidence);
    if (values.length === 1) add(field.label, field.display?.(values[0]) ?? values[0]);
  }
  const delivery = describedDelivery(title, description);
  if (delivery !== undefined) add("Çatdırılma", delivery ? "Var" : "Yoxdur");
  const text = evidence.title + ". " + evidence.description;
  add("Zəmanət", warranty(text));
  if (category === "66") {
    const runtime = text.match(/\b([1-9]\d?) saat (?:batareya|isleme muddeti)\b/);
    if (runtime) add("Batareya müddəti", runtime[1] + " saat");
  }
  return facts;
}
