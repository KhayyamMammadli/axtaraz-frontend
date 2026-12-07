import { proxyPublic } from "@/features/payments/proxy";

/** Paid services of an ad (VIP / Premium / Təcili) with their prices, days and the payment notice */
export function GET() {
  return proxyPublic("payments/announcement-services", "Xidmətlər yüklənmədi. Yenidən cəhd edin.");
}
