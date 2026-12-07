import { paymentFields, proxyMy } from "@/features/payments/proxy";

/** What will be paid: amount, days, period and the notice of the warning modal */
export function POST(request: Request) {
  return proxyMy(request, "my/payments/quote", { method: "POST", allowed: paymentFields, fallback: "Ödəniş məlumatı yüklənmədi. Yenidən cəhd edin." });
}
