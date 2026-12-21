import type { Listing } from "@/features/listings/data";
import type { Ownership } from "@/features/ownerships/api";
import { birlikId, servicesCategory } from "@/features/ownerships/business-cards";
import type { LocalOffer } from "@/features/ownerships/business-inventory";
import { highlights, includedBenefits, plans } from "./plans";

const displayPrice = 1;
const business = { id: birlikId, name: "Birlik İş Adamları Cəmiyyəti", href: `/ownerships/${birlikId}`, featured: true };

// The profile and Favorites use the same cards. Only the detail route needs the full data.
export const membershipListings: Listing[] = plans.map((_, index) => {
  const number = index + 1;
  const slug = `birlik-uzvluk-paketi-${number}`;
  return {
    id: slug, slug, business, adType: "offer", sellerType: "business",
    category: "Xidmətlər", title: `Üzvlük paketi ${number}`,
    price: `${displayPrice} ₼`, priceAmount: displayPrice, publishedAt: "2026-12-21T12:06:52+04:00",
    location: "Bakı", age: "", image: `/img/birlik/uzvluk-${number}.svg?v=2`,
  };
});

export const membershipOffers: LocalOffer[] = membershipListings.map((card, index) => ({
  card, title: card.title, category: servicesCategory, ad_type: card.adType,
  description: [plans[index], ...includedBenefits(index).map(item => item.title)].join(" "),
}));

export function membershipDetails(card: Listing, owner: Ownership): Listing {
  const index = membershipListings.findIndex(item => item.slug === card.slug);
  const items = includedBenefits(index);
  const details = items.map(({ title, value }) => value === true ? title : `${title} — ${value}`);
  return {
    ...card,
    seller: { ...business, image: owner.main_image_full || owner.main_image || undefined },
    address: owner.address ?? undefined,
    hasPhone: owner.has_phone,
    phone: owner.mobile_number || undefined,
    specs: [{ label: "Üzvlük müddəti", value: "1 il" },
      ...highlights.map(row => ({ label: row[0], value: String(row[index + 1]) }))],
    description: [
      `${business.name} · ${plans[index]}`,
      "Üzvlük şərtləri barədə ətraflı məlumat üçün Birliklə əlaqə saxlayın.",
      "İllik üzvlüyə daxil olan xidmətlər",
      details.map(text => `• ${text}`).join("\n"),
    ].join("\n\n"),
  };
}
