import { birlikCard } from "@/app/ownerships/birlik/profile";
import { localSamplesEnabled } from "@/features/search/sample-access";
import type { Ownership } from "@/features/ownerships/api";
import { isFeaturedBusiness } from "@/features/ownerships/featured-business";
import { PremiumBusinessesCarousel } from "./premium-businesses-carousel";

/** Businesses of the home page: they come with the cached home data (features/home/home-api.ts) */
export function PremiumBusinesses({ businesses }: { businesses: Ownership[] }) {
  const featured = businesses.filter(isFeaturedBusiness);

  // A published profile takes priority over the local draft.
  const preview = localSamplesEnabled() && !businesses.some(item =>
    item.subdomain?.toLowerCase() === "birlik" || item.title.trim().toLocaleLowerCase("az") === birlikCard.title.toLocaleLowerCase("az")
  ) ? { business: birlikCard, href: "/ownerships/birlik" as const, title: "Birlik", subtitle: "İş Adamları Cəmiyyəti" } : undefined;

  if (!featured.length && !preview) return null;

  return <PremiumBusinessesCarousel businesses={featured} preview={preview} />;
}
