import type { Ownership } from "./api";
import type { LocalProfile } from "./profile-card-data";

// Category from the business creation form, shared by the local profiles.
export const servicesCategory = { id: 4, title: "Xidmətlər" } as const;

export type LocalPreview = {
  business: Ownership;
  href: `/ownerships/${LocalProfile}`;
  title: string;
};

export type BusinessCardEntry = { business: Ownership; preview?: LocalPreview };

export function businessCards(published: Ownership[], previews: LocalPreview[] = []) {
  const cards: BusinessCardEntry[] = published.map(business => ({ business }));
  cards.splice(1, 0, ...previews.map(preview => ({ business: preview.business, preview })));
  return cards;
}

export function unpublishedPreviews(businesses: Ownership[], drafts: LocalPreview[]) {
  return drafts.filter(({ business, href }) => !businesses.some(item => item.status === "active" && (
    item.subdomain?.toLowerCase() === href.split("/").pop()
    || item.title.trim().toLocaleLowerCase("az") === business.title.toLocaleLowerCase("az")
  )));
}
