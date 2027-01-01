import { membershipOffers } from "@/app/ownerships/birlik/membership-listings";
import type { Listing } from "@/features/listings/data";
import type { Ownership } from "@/features/ownerships/api";
import { isBirlik } from "@/features/ownerships/business-contact";
import { withTrialPrice } from "./sample-discount";
import { getLocalSamples } from "./local-samples";
import { publicBusinesses } from "./public-entries";
import { rankListings } from "./search-relevance";
import { OTHER_SERVICES_CATEGORY, SERVICES_CATEGORY } from "./service-filters";

export type FrontendListing = Listing & {
  categoryId: string;
  parentId: string;
  categoryName: string;
  href: string;
};

// These offers use the standard ad detail route. Only the owning public profile
// can contribute listings, even if the same title appears on another business.
const businessOffers: FrontendListing[] = membershipOffers.map(({ card, description }) => ({
  ...card, description, href: `/ad/${card.slug}`,
  categoryId: OTHER_SERVICES_CATEGORY, parentId: SERVICES_CATEGORY, categoryName: "Digər",
}));

export function publishedBusinessListings(businesses: Ownership[]) {
  return businesses.some(item => item.status === "active" && isBirlik(item)) ? businessOffers : [];
}

export async function frontendInventory(categoryId?: string, term = "") {
  const samples = await withTrialPrice(getLocalSamples(categoryId, term));
  const scoped = businessOffers.filter(item => !categoryId || item.categoryId === categoryId || item.parentId === categoryId);
  const matches = term.trim() ? rankListings(scoped, term) : scoped;
  if (!matches.length) return samples;
  const published = publishedBusinessListings(await publicBusinesses());
  return [...matches.filter(item => published.includes(item)), ...samples];
}
