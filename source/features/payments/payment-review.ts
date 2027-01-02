import { selectedServices } from "../listings/promotion-tariffs";
import { checkedCredit } from "./ad-credit";
import type { PaymentRequest, PaymentQuote, PaymentStart, PaymentTransaction } from "./api";
import { currentBalance, loadAccountBusiness } from "../ownerships/business-plans";

const bakuTime = new Intl.DateTimeFormat("az-AZ", {
  timeZone: "Asia/Baku", day: "2-digit", month: "2-digit", year: "numeric",
  hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

/** Existing offset-free display dates are already local. Never reinterpret them in the browser's timezone. */
export function paymentTime(value: string) {
  const raw = value.trim();
  if (!/(?:Z|[+-]\d\d:?\d\d)$/i.test(raw)) {
    return raw.replace(/^(\d{4})-(\d\d)-(\d\d)[T ](\d\d:\d\d)(?::\d\d(?:\.\d+)?)?$/, "$3.$2.$1, $4");
  }
  const time = new Date(raw);
  if (!Number.isFinite(time.getTime())) return raw;
  // Browsers with different locale data disagree on az-AZ date order.
  const parts = Object.fromEntries(bakuTime.formatToParts(time).map(part => [part.type, part.value]));
  return `${parts.day}.${parts.month}.${parts.year}, ${parts.hour}:${parts.minute}`;
}

export function paymentPath(value: string | null | undefined, origin: string, fallback: string) {
  if (!value || /[\\\u0000-\u001f\u007f]/.test(value) || !/^\/(?![/\\])/.test(value)) return fallback;
  const url = new URL(value, origin);
  if (url.origin !== origin || /^\/[/\\]/.test(url.pathname)) return fallback;
  url.searchParams.delete("payment");
  return url.pathname + url.search + url.hash;
}

export function gatewayDestination(value: string | null, origin: string) {
  if (!value || /[\\\u0000-\u001f\u007f]/.test(value) || !/^(?:https?:\/\/|\/(?![/\\]))/i.test(value)) return null;
  try {
    const url = new URL(value, origin);
    if (url.username || url.password) return null;
    if (url.origin === origin) return url.pathname === "/payments/pashapay" ? url : null;
    return url.protocol === "https:" ? url : null;
  } catch {
    return null;
  }
}

function matchesSelection(quote: PaymentQuote, ids?: number[]) {
  const plan = quote.promotion_plan;
  if (!ids) return quote.keyword !== "listing_bundle" && !plan?.items;
  const lines = plan?.items;
  if (quote.keyword !== "listing_bundle" || !plan || !Array.isArray(lines) ||
      ids.length < 2 || ids.length > 3 || lines.length !== ids.length ||
      new Set(ids).size !== ids.length || new Set(lines.map(line => line?.id)).size !== ids.length ||
      selectedServices(lines.map(line => line?.type)).length !== lines.length || lines[0].id !== quote.service_id) return false;
  return lines.every(line => ids.includes(line.id) && Number.isSafeInteger(line.id) && line.id > 0 &&
    [line.tariff, line.price, line.saving].every(n => Number.isSafeInteger(n) && n >= 0) &&
    line.saving <= line.price && line.price <= line.tariff) &&
    lines.reduce((sum, line) => sum + line.price, 0) === plan.price &&
    lines.reduce((sum, line) => sum + line.saving, 0) === plan.saving;
}

function sameServices(transaction: PaymentTransaction, quote: PaymentQuote) {
  const items = quote.promotion_plan?.items;
  const paid = transaction.promotion_plan?.items;
  if (!items) return !paid;
  return Array.isArray(paid) && items.length === paid.length && items.every((line, index) => {
    const other = paid[index];
    return line.id === other?.id && line.type === other.type && line.tariff === other.tariff &&
      line.price === other.price && line.saving === other.saving;
  }) && transaction.ad_credit?.debit === quote.ad_credit?.debit;
}

export function checkedQuote(quote: PaymentQuote, expected: string | PaymentRequest) {
  const purpose = typeof expected === "string" ? expected : expected.purpose;
  if (typeof expected !== "string" && expected.purpose === "announcement_service" &&
      (quote?.item_id !== expected.product_id || !matchesSelection(quote, expected.item_type_ids) ||
       (!expected.item_type_ids && quote.service_id !== expected.item_type_id))) {
    throw new Error("Elan və ya reklam xidməti uyğun gəlmir. Seçimi yenidən yoxlayın.");
  }
  if (!quote || quote.purpose !== purpose || quote.currency !== "AZN" ||
      typeof quote.amount_azn !== "string" || !/^\d+(?:\.\d{1,2})?$/.test(quote.amount_azn) ||
      !Number.isSafeInteger(quote.amount) || quote.amount < 0 || Math.round(Number(quote.amount_azn) * 100) !== quote.amount ||
      (quote.purchase_blocked !== undefined && typeof quote.purchase_blocked !== "boolean") ||
      !quote.service_title || !quote.item_title || !Number.isSafeInteger(quote.days) || quote.days < 0) {
    throw new Error("Ödəniş məlumatları natamamdır. Seçimi yenidən yoxlayın.");
  }
  const plan = quote.promotion_plan;
  if (plan && (!plan.active || typeof plan.active !== "object" ||
      ![plan.price, plan.saving, plan.included, plan.extra, plan.bonus, plan.vip_seconds].every(n => Number.isSafeInteger(n) && n >= 0)
      || plan.price - plan.saving !== quote.amount + (quote.ad_credit?.debit ?? 0))) {
    throw new Error("Reklamın müddətini və məbləğini yenidən yoxlayın.");
  }
  const remainingDays = Number.isSafeInteger(quote.remaining_days) && quote.remaining_days! >= 0 ? quote.remaining_days : undefined;
  // Package switches can use different carry-over rules. Sum only confirmed listing extensions.
  const totalDays = quote.purpose === "announcement_service" && quote.extends === true && !quote.purchase_blocked
    && remainingDays != null && quote.current_ends_at && quote.ends_at
    && Number.isSafeInteger(remainingDays + quote.days) ? remainingDays + quote.days : undefined;
  return {
    plan,
    credit: purpose === "announcement_service" ? checkedCredit(quote.ad_credit, quote.amount, quote.amount_azn) : undefined,
    itemTitle: quote.item_title, serviceTitle: quote.service_title, days: quote.days,
    amountAzn: quote.amount_azn, notice: quote.notice, startsAt: quote.starts_at,
    endsAt: quote.ends_at, extends: quote.extends,
    currentEndsAt: typeof quote.current_ends_at === "string" ? quote.current_ends_at : undefined,
    remainingDays, totalDays,
    overlaps: Array.isArray(quote.overlapping_benefits)
      ? [...new Set(quote.overlapping_benefits.flatMap(item => typeof item === "string" && item.trim() ? [item.trim()] : []))] : [],
    blocked: quote.purchase_blocked === true,
    // Discount of a promo code: shown only when the server sent all of it in its exact decimal form
    promo: typeof quote.promo_code === "string" && quote.promo_code && Number.isSafeInteger(quote.discount_percent)
      && typeof quote.original_amount_azn === "string" && /^\d+(?:\.\d{1,2})?$/.test(quote.original_amount_azn)
      && typeof quote.discount_amount_azn === "string" && /^\d+(?:\.\d{1,2})?$/.test(quote.discount_amount_azn)
      ? { code: quote.promo_code, percent: quote.discount_percent!, originalAzn: quote.original_amount_azn, discountAzn: quote.discount_amount_azn }
      : undefined,
  };
}

// Compare the price of the service before the advertising balance is spent.
// A zero cash payment does not imply a free service.
export function promotionDifference(review: { credit?: ReturnType<typeof checkedCredit>; amountAzn: string; promo?: { originalAzn: string } }, estimate: number) {
  const confirmed = review.credit ? review.credit.tariff - review.credit.discount
    : Math.round(Number(review.promo?.originalAzn ?? review.amountAzn) * 100);
  const expected = Math.round(estimate * 100);
  return confirmed === expected ? undefined : { confirmed: confirmed / 100, higher: confirmed > expected };
}

export function checkTransaction(transaction: PaymentTransaction, expected: PaymentStart) {
  const { quote } = expected;
  if (!transaction?.transaction_id || transaction.transaction_id !== expected.transaction.transaction_id ||
      transaction.purpose !== quote.purpose || transaction.keyword !== quote.keyword ||
      (quote.item_id !== undefined && transaction.item_id !== quote.item_id) ||
      (quote.service_id !== undefined && transaction.service_id !== quote.service_id) ||
      !sameServices(transaction, quote) || transaction.currency !== quote.currency ||
      transaction.days !== quote.days || transaction.amount !== quote.amount ||
      typeof transaction.amount_azn !== "string" || Number(transaction.amount_azn) !== Number(quote.amount_azn)) {
    throw new Error("Əməliyyatın məlumatları uyğun gəlmir. Ödənişi «Xərclər» bölməsində yoxlayın.");
  }
}

// Compare the displayed minute in Baku, preserving offset-free local dates.
export function extensionNotice(expected: string, actual: string | null) {
  if (!actual) return "Yeni bitmə vaxtı təsdiqlənməyib. Xidmət müddətini kabinetdə yoxlayın.";
  const minute = (date: string) => paymentTime(date).replace(",", "").replace(/(\d\d:\d\d):\d\d$/, "$1");
  if (minute(expected) !== minute(actual)) {
    return "Bitmə vaxtı təklifdən fərqlənir. Təklifdə " + paymentTime(expected) + ", təsdiqdə " + paymentTime(actual) + ".";
  }
}

export async function paidPackageBalance(businessId: number, packageId: number, signal: AbortSignal, expectedEnd?: string | null) {
  const account = await loadAccountBusiness(businessId, signal);
  if (account.package?.id !== packageId) return;
  const balance = currentBalance(account);
  // A renewal can reuse the package ID while its old balance is still cached.
  if (expectedEnd && balance?.end && extensionNotice(expectedEnd, balance.end)) return;
  return balance;
}
