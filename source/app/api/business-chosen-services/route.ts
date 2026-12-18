import { proxyPublic } from "@/features/payments/proxy";

/** Periods of the chosen level of a business (e.g. 30 / 90 days) with their prices and the payment notice */
export function GET() {
  return proxyPublic("payments/business-chosen-services", "Xidmətlər yüklənmədi. Yenidən cəhd edin.");
}
