import type { Ownership } from "@/features/ownerships/api";
import { PremiumBusinessesCarousel } from "./premium-businesses-carousel";

/** Businesses of the home page: they come with the cached home data (features/home/home-api.ts) */
export function PremiumBusinesses({ businesses }: { businesses: Ownership[] }) {
  const active = businesses.filter((business) => business.status === "active");

  if (active.length === 0) return null;

  return <PremiumBusinessesCarousel businesses={active} />;
}
