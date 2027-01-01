import { propertyDocuments, propertyRecord, type PropertyFields } from "@/features/search/property-record";
import { APARTMENTS_CATEGORY } from "@/features/search/property-filter-fields";
import { isJobCategory } from "@/features/search/price-range";
import type { ProductSpec } from "./product-detail-specs";

export const salaryPeriods = { hourly: "Saatlıq", daily: "Günlük", monthly: "Aylıq" } as const;
export type ExtraFacts = {
  model?: unknown;
  condition?: unknown;
  warranty_months?: unknown;
  delivery_fee?: unknown;
  salary_period?: unknown;
  salary_negotiable?: unknown;
};

export function salaryFields(item: ExtraFacts & { params?: ExtraFacts }) {
  return {
    salary_period: item.salary_period === undefined ? item.params?.salary_period : item.salary_period,
    salary_negotiable: item.salary_negotiable === undefined ? item.params?.salary_negotiable : item.salary_negotiable,
  };
}

// Explicit null is an unknown value. Only legacy rows with no field use text matching.
export function rewardFields(item: { reward_enabled?: unknown; reward_amount?: unknown; params?: { reward_enabled?: unknown; reward_amount?: unknown } }) {
  const value = item.reward_enabled === undefined ? item.params?.reward_enabled : item.reward_enabled;
  return {
    enabled: typeof value === "boolean" || value === undefined ? value : null,
    amount: item.reward_amount === undefined ? item.params?.reward_amount : item.reward_amount,
  };
}

export function salaryPeriod(value: unknown) {
  if (value === "hourly" || value === "daily" || value === "monthly") return value;
  for (const period of ["hourly", "daily", "monthly"] as const) {
    if (salaryPeriods[period] === value) return period;
  }
  return value === undefined ? undefined : null;
}

// The API can carry a legacy zero placeholder for a negotiated salary or a lost item.
// Only actual prices participate in numeric search, sorting and suggestions.
export function listingPriceAmount(item: ExtraFacts & {
  price?: unknown; category_id?: unknown; category?: { id?: unknown } | null; ad_type?: unknown; params?: ExtraFacts;
}, fallbackCategory = "") {
  const category = String(item.category_id ?? item.category?.id ?? fallbackCategory);
  if (item.ad_type === "lost" || (isJobCategory(category) && salaryFields(item).salary_negotiable === true)) return;
  if (typeof item.price !== "number" && (typeof item.price !== "string" || !item.price.trim())) return;
  const value = Number(item.price);
  return Number.isFinite(value) && value >= 0 ? value : undefined;
}

export function salaryAmount(category: string, data: ExtraFacts, amount: string) {
  if (!isJobCategory(category)) return amount;
  if (data.salary_negotiable === true) return "Razılaşma yolu ilə";
  const period = salaryLabel(data.salary_period);
  return period && amount ? amount + " · " + period : amount;
}

export function salaryLabel(value: unknown) {
  const period = salaryPeriod(value);
  if (period) return salaryPeriods[period];
}

export function amount(value: unknown) {
  if (typeof value !== "number" && typeof value !== "string") return;
  const text = String(value).trim();
  if (/^\d+(?:\.\d{1,2})?$/.test(text) && Number.isFinite(Number(text))) return Number(text);
}

export function productInputs(data: ExtraFacts) {
  const months = amount(data.warranty_months);
  return {
    model: typeof data.model === "string" ? data.model.trim() : undefined,
    condition: data.condition === "used" || data.condition === "new" ? data.condition : undefined,
    warranty_months: Number.isSafeInteger(months) ? months : undefined,
    delivery_fee: amount(data.delivery_fee),
  };
}

// Structured metadata wins over a generic yes/no field and over text extraction.
export function publishedFacts(category: string, data: ExtraFacts & PropertyFields, specs: ProductSpec[]) {
  const facts = new Map(specs.map(fact => [fact.label, fact]));
  function add(label: string, value?: string) {
    if (value) facts.set(label, { label, value });
  }
  if (category === APARTMENTS_CATEGORY) {
    const home = propertyRecord(data);
    if (home.floor) add("Mərtəbə", String(home.floor));
    if (home.buildingFloors) add("Binanın mərtəbə sayı", String(home.buildingFloors));
    if (home.deed) add("Çıxarış", home.deed === "yes" ? "Var" : "Yoxdur");
    if (home.documentType) add("Sənəd növü", propertyDocuments[home.documentType]);
  }
  const { model, condition, warranty_months: months, delivery_fee: fee } = productInputs(data);
  if (model) add("Model", model);
  if (condition) add("Vəziyyət", condition === "new" ? "Yeni" : "İşlənmiş");
  if (months !== undefined) add("Zəmanət", months ? months + " ay" : "Yoxdur");
  if (fee !== undefined) add("Çatdırılma", fee ? new Intl.NumberFormat("az-AZ").format(fee) + " ₼" : "Ödənişsiz");
  return [...facts.values()];
}

export function activeSellerCount(value: unknown) {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0 ? value : undefined;
}

export function inactiveNotice(raw: unknown) {
  if (!raw || typeof raw !== "object" || !("status" in raw) || typeof raw.status !== "string" || !raw.status.trim()) return;
  return {
    status: raw.status,
    label: "label" in raw && typeof raw.label === "string" ? raw.label.trim() : "",
    reason: "reason" in raw && typeof raw.reason === "string" ? raw.reason.trim() : "",
  };
}

export function ownerListing<T extends { inactive?: unknown; inactive_notice?: unknown }>(item: T) {
  const { inactive, inactive_notice, ...rest } = item;
  const current = inactiveNotice(inactive_notice);
  const legacy = inactiveNotice(inactive);
  return { ...rest, inactive: current ?? legacy };
}
