import type { PaymentTransaction } from "./api";
import { paymentTime } from "./payment-review";

export const simulationNotice = "Sınaq ödənişidir. Hesabınızdan real vəsait tutulmayacaq.";

const closedStatuses = ["paid", "cancelled", "expired", "failed"] as const;
type ClosedStatus = (typeof closedStatuses)[number];

export function simulationState(id: string, payment: PaymentTransaction) {
  if (!id || payment?.transaction_id !== id) throw new Error("Əməliyyat nömrəsi uyğun gəlmir.");
  if (payment.status === "pending") return "pending";
  if (closedStatuses.some(status => status === payment.status)) return "closed";
  throw new Error("Əməliyyatın statusu məlum deyil.");
}

// Optional event information may be absent, particularly on older transactions.
// A service expiry, page load or generic edit time is never a payment status time.
type EventFields = Partial<Record<"status_changed_at" | "status_reason" | "cancelled_at" | "failed_at" | "expired_at", string | null>>;
export function paymentEvent(payment: PaymentTransaction & EventFields) {
  const status = closedStatuses.find(value => value === payment.status);
  if (!status) return null;
  const times: Record<ClosedStatus, string | undefined | null> = {
    paid: payment.paid_at,
    cancelled: payment.cancelled_at,
    expired: payment.expired_at,
    failed: payment.failed_at,
  };
  const time = [times[status], payment.status_changed_at].find((value): value is string => {
    if (typeof value !== "string") return false;
    const local = /^(\d\d)\.(\d\d)\.(\d{4}),? ([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.exec(value.trim());
    if (local) {
      const day = new Date(Date.UTC(+local[3], +local[2] - 1, +local[1]));
      return day.getUTCDate() === +local[1] && day.getUTCMonth() === +local[2] - 1;
    }
    const match = /^(\d{4})-(\d\d)-(\d\d)[T ]([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d+)?)?(?:Z|[+-]\d\d:?\d\d)?$/i.exec(value.trim());
    if (!match || !Number.isFinite(Date.parse(value.trim().replace(" ", "T")))) return false;
    const date = new Date(Date.UTC(+match[1], +match[2] - 1, +match[3]));
    return date.getUTCDate() === +match[3] && date.getUTCMonth() === +match[2] - 1;
  });
  const reason = typeof payment.status_reason === "string" ? payment.status_reason.trim() : "";
  return { time: time ? paymentTime(time) : undefined, reason };
}
