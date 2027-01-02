import { checkedQuote, checkTransaction } from "./payment-review";
import { PaymentRequestError, startPayment, type PaymentRequest } from "./api";

// Keep only the opaque retry key, never a gateway URL, token or payment details.
// An uncertain retry reuses the server-side attempt key.
export function paymentAttemptKey(target: PaymentRequest, customerId: number) {
  const ids = target.purpose === "business_package"
    ? [target.ownership_id, target.package_id, target.days]
    : target.purpose === "business_chosen" ? [target.ownership_id, target.item_type_id]
    : [target.product_id, ...(target.item_type_ids ? [...target.item_type_ids].sort((a,b) => a-b) : [target.item_type_id])];
  return ["axtar", "payment", customerId, target.purpose, ...ids].join(":");
}

const inFlight = new Set<string>();
const memory = new Map<string, string>();

export function unresolvedAttempt(key: string) {
  try { return sessionStorage.getItem(key) ?? memory.get(key); }
  catch { return memory.get(key); }
}

function remember(key: string, id?: string) {
  if (id) memory.set(key, id);
  else memory.delete(key);
  try {
    if (id) sessionStorage.setItem(key, id);
    else sessionStorage.removeItem(key);
  } catch { /* The in-memory lock also works when storage is disabled. */ }
}

export async function beginPayment(target: PaymentRequest, path: string, key: string, reviewed: boolean) {
  if (inFlight.has(key)) throw new Error("Ödəniş sorğusu artıq göndərilib. Cavabı gözləyin.");
  const previous = unresolvedAttempt(key);
  if (previous && !reviewed) throw new Error("Əvvəlki ödənişin statusunu yoxlayın.");
  const id = previous ?? crypto.randomUUID();
  inFlight.add(key);
  remember(key, id);
  try {
    const result = await startPayment(target, path, id);
    if (!result?.transaction?.transaction_id) throw new Error("Ödəniş nömrəsi alınmadı.");
    const review = checkedQuote(result.quote, target);
    checkTransaction(result.transaction, result);
    if (!["paid", "pending", "failed", "cancelled", "expired"].includes(result.transaction.status)) {
      throw new Error("Ödənişin statusunu «Xərclər» bölməsində yoxlayın.");
    }
    if (result.transaction.status === "pending" && result.gateway?.mode !== "modal" &&
        !(result.gateway?.mode === "redirect" && result.gateway.url?.trim())) {
      throw new Error("Ödəniş keçidi əlçatan deyil. Statusu «Xərclər» bölməsində yoxlayın.");
    }
    remember(key);
    return { result, review };
  } catch (error) {
    // Transport failures can hide a successful start. Do not retry them automatically.
    if (error instanceof PaymentRequestError && (error.status === 409 ||
        (!previous && [400, 401, 403, 404, 422].includes(error.status)))) remember(key);
    throw error;
  } finally {
    inFlight.delete(key);
  }
}
