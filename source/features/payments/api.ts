import { accountJson } from "@/features/auth/account-scope";
import { paymentPath } from "./payment-review";

/** What is paid. Only ids: the amount, the days and the period always come from the server. */
export type PaymentRequest = (
  | { purpose: "announcement_service"; product_id: number; item_type_id: number; item_type_ids?: never }
  | { purpose: "announcement_service"; product_id: number; item_type_ids: number[]; item_type_id?: never }
  | { purpose: "business_package"; ownership_id: number; package_id: number; days: number }
  | { purpose: "business_chosen"; ownership_id: number; item_type_id: number }
) & {
  /** Typed by the customer; the discount itself is read by the server from its database */
  promo_code?: string;
};

/** Discount of a promo code as the server counted it (null fields without a code) */
export type PromoDiscount = {
  promo_code?: string | null; discount_percent?: number | null;
  original_amount_azn?: string | null; discount_amount_azn?: string | null;
};

export type PromotionPlan = {
  items?: { id: number; type: import("../listings/promotion-tariffs").Promotion; tariff: number; price: number;
    saving: number; starts_at: string; ends_at: string }[];
  active: Record<string, string>; price: number; saving: number; bonus: number;
  included: number; extra: number; queued: boolean; vip_seconds: number;
};

export type PaymentQuote = {
  promotion_plan?: PromotionPlan | null;
  item_id?: number; service_id?: number;
  ad_credit?: import("./ad-credit").AdCredit | null;
  purpose: string; item_title: string; service_title: string; keyword: string; days: number;
  amount: number; amount_azn: string; currency: string; notice: string | null;
  starts_at: string; ends_at: string; extends: boolean;
  remaining_days?: number; current_ends_at?: string;
  overlapping_benefits?: string[]; purchase_blocked?: boolean;
} & PromoDiscount;

export type PaymentTransaction = {
  promotion_plan?: PromotionPlan | null;
  item_id?: number; service_id?: number; ad_credit?: import("./ad-credit").AdCredit | null;
  transaction_id: string; payment_direction: string; status: string; purpose: string; keyword: string;
  item_title: string | null; service_title: string | null; days: number; amount: number; amount_azn: string;
  currency: string; reference: string | null; starts_at: string | null; ends_at: string | null;
  paid_at: string | null; return_url: string | null;
} & PromoDiscount;

export type PaymentStart = { transaction: PaymentTransaction; quote: PaymentQuote; gateway: { mode: "modal" | "redirect" | "none"; url: string | null; token: string | null } };

export type BusinessPackage = {
  id: number; title: string; slug: string; level: string; parent_id: number | null; notice: string | null;
  /** Set in the panel */
  image?: string | null;
  prices: { days: number; price: string }[];
  features: { feature_id: number; key: string; title: string; value_type: "boolean" | "number" | "text"; value: string | null; explain: string | null; inherited: boolean }[];
};

export type AnnouncementService = {
  supports_bundle?: boolean;
  bonus_per_day?: number;
  type: "vip" | "premium" | "urgent" | "bump"; title: string;
  options: { id: number; days: number; amount: number; amount_azn: string; notice: string | null }[];
};

/** Chosen level of a business: shown on the home page, bought apart from the package */
export type BusinessChosenService = {
  title: string;
  options: { id: number; days: number; amount: number; amount_azn: string; description: string | null; notice: string | null }[];
};
export class PaymentRequestError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

// Public price lists stay valid when the customer signs in or out.
async function publicCatalog(url: string, init?: RequestInit) {
  const response = await fetch(url, { cache: "no-store", ...init });
  return { response, payload: await response.json().catch(() => null) };
}

async function call<T>(url: string, init: RequestInit | undefined, fallback: string): Promise<T> {
  const { response, payload } = url.startsWith("/api/my/")
    ? await accountJson(url, init)
    : await publicCatalog(url, init);
  if (!response.ok || payload?.success !== true) throw new PaymentRequestError(typeof payload?.message === "string" && payload.message ? payload.message : fallback, response.status);
  return payload.data as T;
}

const post = (body?: unknown, attemptId?: string): RequestInit => ({
  method: "POST",
  headers: { "Content-Type": "application/json", ...(attemptId ? { "Idempotency-Key": attemptId } : {}) },
  body: JSON.stringify(body ?? {}),
});

export const quotePayment = (request: PaymentRequest, signal?: AbortSignal) => call<PaymentQuote>("/api/my/payments/quote", { ...post(request), signal }, "Ödəniş məlumatı yüklənmədi.");
export const startPayment = (request: PaymentRequest, returnUrl: string, attemptId: string) => call<PaymentStart>("/api/my/payments", post({ ...request, return_url: returnUrl }, attemptId), "Ödəniş başladılmadı.");
export const confirmPayment = (transactionId: string) => call<PaymentTransaction>(`/api/my/payments/${encodeURIComponent(transactionId)}/confirm`, post({}, `confirm-${transactionId}`), "Ödəniş təsdiqlənmədi.");
export const loadPayment = (transactionId: string, signal?: AbortSignal) => call<PaymentTransaction>(`/api/my/payments/${encodeURIComponent(transactionId)}`, { signal }, "Ödəniş məlumatı yüklənmədi.");
export const cancelPayment = (transactionId: string) => call<PaymentTransaction>(`/api/my/payments/${encodeURIComponent(transactionId)}/cancel`, post(), "Ödəniş ləğv edilmədi.");

/** Query key the payment center returns with: /ad/x?payment=<transaction_id> */
export const PAYMENT_RETURN_PARAM = "payment";

/**
 * Address the customer is sent back to after the payment center: the page the payment was started from (a path of
 * this site, kept by the server) with ?payment=<id>. Anything that is not a path of this site goes to the cabinet.
 */
export function paymentReturnHref(transaction: Pick<PaymentTransaction, "transaction_id" | "return_url" | "purpose">) {
  const fallback = transaction.purpose === "business_package" || transaction.purpose === "business_chosen" ? "/account/businesses" : "/account/listings";
  const path = paymentPath(transaction.return_url, window.location.origin, fallback);
  const url = new URL(path, window.location.origin);
  url.searchParams.set(PAYMENT_RETURN_PARAM, transaction.transaction_id);
  return `${url.pathname}${url.search}${url.hash}`;
}

export const loadBusinessPackages =(signal?: AbortSignal) => call<BusinessPackage[]>("/api/business-packages", { signal }, "Paketlər yüklənmədi.");
export const loadAnnouncementServices = (signal?: AbortSignal) => call<AnnouncementService[]>("/api/announcement-services", { signal }, "Xidmətlər yüklənmədi.");
export const loadBusinessChosenServices = (signal?: AbortSignal) => call<BusinessChosenService>("/api/business-chosen-services", { signal }, "Xidmətlər yüklənmədi.");

/** Feature of a package by its key (the package's own value or the one inherited from its parents) */
export function packageFeature(plan: BusinessPackage | undefined, key: string) {
  return plan?.features.find(feature => feature.key === key);
}

/** Listings a package allows (the `listings` feature); null when the package sets none */
export function packageListings(plan: BusinessPackage | undefined) {
  const value = Number(packageFeature(plan, "listings")?.value);
  return Number.isInteger(value) && value > 0 ? value : null;
}

/** Gallery photos a package gives (the `gallery` feature); 15 when the package sets none */
export function packageGalleryLimit(plan: BusinessPackage | undefined) {
  const value = Number(packageFeature(plan, "gallery")?.value);
  return Number.isInteger(value) && value > 0 ? Math.min(value, 100) : 15;
}

/** "49.00" => "49", "49.50" => "49.50": prices are shown as the server sent them, never recalculated */
export function formatAzn(value: string) {
  return value.endsWith(".00") ? value.slice(0, -3) : value;
}

/** Line of a package feature for the plan card: its explanation, or the title with the value */
export function featureLabel(feature: BusinessPackage["features"][number]) {
  if (feature.explain) return feature.explain;
  if (feature.value_type === "boolean") return feature.title;
  return `${feature.title}: ${feature.value ?? ""}`;
}
