import { paymentFields, proxyMy } from "@/features/payments/proxy";

/** Starts a payment ("Davam et" of the warning modal) */
export function POST(request: Request) {
  return proxyMy(request, "my/payments", { method: "POST", allowed: paymentFields, fallback: "Ödəniş başladılmadı. Yenidən cəhd edin." });
}
