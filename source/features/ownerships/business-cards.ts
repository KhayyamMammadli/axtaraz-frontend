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

/** Real businesses (by subdomain) that offer neither delivery nor credit/interest: their cards show no truck or percent icon */
const noDeliveryNoCredit = new Set(["birlik", "gentense", "aveoacademy"]);

export function businessCardIcons(id: number, profile?: LocalProfile, subdomain?: string | null) {
  const plain = noDeliveryNoCredit.has(subdomain?.trim().toLowerCase() ?? "");
  const birlik = id === birlikId || profile === "birlik";
  const tedu = id === teduId || profile === "tedu";
  return {
    delivery: !plain && !birlik && !tedu && id !== academyId && id !== gentenseId,
    payment: !plain && !birlik,
  };
}

/** A new random order on every call (Fisher–Yates), so the business lists come shuffled on every page load */
export function shuffled<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[other]] = [copy[other], copy[index]];
  }
  return copy;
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
