import type { PaymentRequest, PaymentStart, PaymentTransaction } from "./api";

// Optional same-tab context for comparing the quote after a redirect. No card,
// gateway, amount, customer profile or status. Only the server can confirm a payment.
type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;
type Review = { expires: number; end?: string; businessId?: number; packageId?: number };
const ttl = 60 * 60 * 1000;
const validId = (value?: number): value is number => typeof value === "number" && Number.isSafeInteger(value) && value > 0;
function storageKey(customer: number, transaction: PaymentTransaction) {
  return ["axtar", "return-review", customer, transaction.transaction_id, transaction.purpose].join(":");
}

export function rememberReview(customer: number | undefined, target: PaymentRequest | undefined, start: PaymentStart, storage?: Store) {
  const { transaction, quote } = start;
  if (!validId(customer) || !target || target.purpose !== transaction.purpose || transaction.status !== "pending"
    || start.gateway.mode !== "redirect" || quote.purchase_blocked || quote.purpose !== target.purpose) return;
  const review: Review = { expires: Date.now() + ttl };
  if (quote.extends && typeof quote.ends_at === "string" && quote.ends_at) review.end = quote.ends_at;
  if (target.purpose === "business_package" && validId(target.ownership_id) && validId(target.package_id)) {
    review.businessId = target.ownership_id;
    review.packageId = target.package_id;
  }
  if (!review.end && !review.businessId) return;
  try {
    (storage ?? sessionStorage).setItem(storageKey(customer, transaction), JSON.stringify(review));
  } catch { /* Storage is optional. Do not interfere with the redirect. */ }
}

export function returnedReview(customer: number | undefined, transaction: PaymentTransaction, storage?: Store) {
  if (!validId(customer) || transaction.status !== "paid") return;
  try {
    const store = storage ?? sessionStorage;
    const key = storageKey(customer, transaction);
    const raw = store.getItem(key);
    if (!raw) return;
    const review: Review = JSON.parse(raw);
    const remaining = review.expires - Date.now();
    if (!Number.isSafeInteger(review.expires) || remaining <= 0 || remaining > ttl) return;
    const end = typeof review.end === "string" && /^[\d.TZ +,:-]{10,48}$/.test(review.end) ? review.end : undefined;
    const plan = transaction.purpose === "business_package" && validId(review.businessId) && validId(review.packageId)
      ? { businessId: review.businessId, packageId: review.packageId } : undefined;
    if (end || plan) return { end, plan };
  } catch { /* A receipt remains accessible even when its optional comparison is unavailable. */ }
}

export function forgetReview(customer: number | undefined, transaction: PaymentTransaction, storage?: Store) {
  if (!validId(customer) || transaction.status === "pending") return;
  try { (storage ?? sessionStorage).removeItem(storageKey(customer, transaction)); }
  catch { /* Session storage may be unavailable. */ }
}
