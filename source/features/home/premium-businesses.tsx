import type { Ownership } from "@/features/ownerships/api";
import { isFeaturedBusiness } from "@/features/ownerships/featured-business";
import { PremiumBusinessesCarousel } from "./premium-businesses-carousel";

/** Businesses of the home page: they come with the cached home data (features/home/home-api.ts) */
export function PremiumBusinesses({ businesses }: { businesses: Ownership[] }) {
  const featured = businesses.filter(isFeaturedBusiness);

  if (featured.length === 0) return null;

  return <PremiumBusinessesCarousel businesses={featured} />;
}
