/** What is paid. Only ids: the amount, the days and the period always come from the server. */
export type PaymentRequest =
  | { purpose: "announcement_service"; product_id: number; item_type_id: number }
  | { purpose: "business_package"; ownership_id: number; package_id: number; days: number }
  | { purpose: "business_chosen"; ownership_id: number; item_type_id: number };

export type PaymentQuote = {
  purpose: string; item_title: string; service_title: string; keyword: string; days: number;
  amount: number; amount_azn: string; currency: string; notice: string | null;
  starts_at: string; ends_at: string; extends: boolean;
};

export type PaymentTransaction = {
  transaction_id: string; payment_direction: string; status: string; purpose: string; keyword: string;
  item_title: string | null; service_title: string | null; days: number; amount: number; amount_azn: string;
  currency: string; reference: string | null; starts_at: string | null; ends_at: string | null;
  paid_at: string | null; return_url: string | null;
};

export type PaymentStart = { transaction: PaymentTransaction; quote: PaymentQuote; gateway: { mode: "modal" | "redirect" | "none"; url: string | null; token: string | null } };

export type BusinessPackage = {
  id: number; title: string; slug: string; level: string; parent_id: number | null; notice: string | null;
  prices: { days: number; price: string }[];
  features: { feature_id: number; key: string; title: string; value_type: "boolean" | "number" | "text"; value: string | null; explain: string | null; inherited: boolean }[];
};

export type AnnouncementService = {
  type: "vip" | "premium" | "urgent"; title: string;
  options: { id: number; days: number; amount: number; amount_azn: string; notice: string | null }[];
};

/** Chosen level of a business: shown on the home page, bought apart from the package */
export type BusinessChosenService = {
  title: string;
  options: { id: number; days: number; amount: number; amount_azn: string; description: string | null; notice: string | null }[];
};

async function call<T>(url: string, init: RequestInit | undefined, fallback: string): Promise<T> {
  const response = await fetch(url, { cache: "no-store", ...init });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload.success !== true) throw new Error(typeof payload.message === "string" && payload.message ? payload.message : fallback);
  return payload.data as T;
}

const post = (body?: unknown): RequestInit => ({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body ?? {}) });

export const quotePayment = (request: PaymentRequest) => call<PaymentQuote>("/api/my/payments/quote", post(request), "Ödəniş məlumatı yüklənmədi.");
export const startPayment = (request: PaymentRequest, returnUrl: string) => call<PaymentStart>("/api/my/payments", post({ ...request, return_url: returnUrl }), "Ödəniş başladılmadı.");
export const confirmPayment = (transactionId: string) => call<PaymentTransaction>(`/api/my/payments/${encodeURIComponent(transactionId)}/confirm`, post(), "Ödəniş təsdiqlənmədi.");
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
  const path = transaction.return_url && /^\/(?![/\\])/.test(transaction.return_url) ? transaction.return_url : fallback;
  const url = new URL(path, window.location.origin);
  if (url.origin !== window.location.origin) return fallback;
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
