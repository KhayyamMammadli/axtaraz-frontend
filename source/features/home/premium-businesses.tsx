import { birlikCard } from "@/app/ownerships/birlik/profile";
import { teduCard } from "@/app/ownerships/tedu/profile";
import { localSamplesEnabled } from "@/features/search/sample-access";
import type { Ownership } from "@/features/ownerships/api";
import { isFeaturedBusiness } from "@/features/ownerships/featured-business";
import { PremiumBusinessesCarousel, type LocalPreview } from "./premium-businesses-carousel";

const drafts: LocalPreview[] = [
  { business: birlikCard, href: "/ownerships/birlik", title: "Birlik", subtitle: "İş Adamları Cəmiyyəti" },
  { business: teduCard, href: "/ownerships/tedu", title: "TEDU.az", subtitle: "Təhsil platforması" },
];

export function PremiumBusinesses({ businesses }: { businesses: Ownership[] }) {
  const featured = businesses.filter(isFeaturedBusiness);
  // A published profile takes priority over its local draft.
  const previews = localSamplesEnabled() ? drafts.filter(({ business, href }) => !businesses.some(item =>
    item.subdomain?.toLowerCase() === href.split("/").pop()
    || item.title.trim().toLocaleLowerCase("az") === business.title.toLocaleLowerCase("az")
  )) : [];

  if (!featured.length && !previews.length) return null;
  return <PremiumBusinessesCarousel businesses={featured} previews={previews}/>;
}
