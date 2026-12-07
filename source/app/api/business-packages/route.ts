import { proxyPublic } from "@/features/payments/proxy";

/** Business packages with the inherited features, the prices per period and the payment notice */
export function GET() {
  return proxyPublic("business-packages", "Paketlər yüklənmədi. Yenidən cəhd edin.");
}
