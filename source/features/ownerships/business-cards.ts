import type { Ownership } from "./api";
import type { LocalProfile } from "./profile-card-data";

// Category from the business creation form, shared by the local profiles.
export const servicesCategory = { id: 4, title: "Xidmətlər" } as const;

export const academyId = 6;
export const birlikId = 7;
export const teduId = 8;
const gentenseId = 9;

export function isAcademy(business: Pick<Ownership, "id" | "subdomain">) {
  return business.id === academyId && business.subdomain === "aveoacademy";
}

export type LocalPreview = {
  business: Ownership;
  profile: LocalProfile;
};

export type BusinessCardEntry = { business: Ownership; preview?: LocalPreview };

export function businessCardIcons(id: number, profile?: LocalProfile) {
  const birlik = id === birlikId || profile === "birlik";
  const tedu = id === teduId || profile === "tedu";
  return {
    delivery: !birlik && !tedu && id !== academyId && id !== gentenseId,
    payment: !birlik,
  };
}

export function businessCards(published: Ownership[], previews: LocalPreview[] = []) {
  const cards: BusinessCardEntry[] = published.map(business => ({ business }));
  cards.splice(1, 0, ...previews.map(preview => ({ business: preview.business, preview })));
  return cards;
}

export function unpublishedPreviews(businesses: Ownership[], drafts: LocalPreview[]) {
  return drafts.filter(({ business, profile }) => !businesses.some(item => item.status === "active" && (
    item.subdomain?.toLowerCase() === profile
    || item.title.trim().toLocaleLowerCase("az") === business.title.toLocaleLowerCase("az")
  )));
}
