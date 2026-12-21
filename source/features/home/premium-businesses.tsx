import type { Ownership } from "@/features/ownerships/api";
import { isFeaturedBusiness } from "@/features/ownerships/featured-business";
import { localBusinessPreviews } from "@/features/ownerships/local-businesses";
import { PremiumBusinessesCarousel } from "./premium-businesses-carousel";

export function PremiumBusinesses({ businesses }: { businesses: Ownership[] }) {
  const featured = businesses.filter(isFeaturedBusiness);
  const previews = localBusinessPreviews(businesses);
  if (!featured.length && !previews.length) return null;
  return <PremiumBusinessesCarousel businesses={featured} previews={previews}/>;
}
