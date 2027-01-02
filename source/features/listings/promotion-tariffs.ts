import { isListingLevel, listingLevelLabels, type ListingLevel } from "./listing-level";

export const promotionDays = [1, 3, 7, 15, 30] as const;
export type PromotionDays = typeof promotionDays[number];
export type Promotion = ListingLevel | "bump";
export const promotionLabels = { bump: "İrəli çək", ...listingLevelLabels };
export const isPromotion = (value: unknown): value is Promotion => value === "bump" || isListingLevel(value);
export const isPromotionDays = (value: unknown): value is PromotionDays => promotionDays.some(day => day === value);

export function promotionPrice(cents: number, discount = 0) {
  const base = cents / 100;
  return { base, price: Math.floor((cents * (100 - discount) + 50) / 100) / 100 };
}

export function promotionMoney(value: number) {
  return (Number.isInteger(value) ? String(value) : value.toFixed(2).replace(".", ",")) + " ₼";
}

export function promotionBenefit(service: Promotion, days: PromotionDays, bonus = 0) {
  if (service === "bump") {
    const frequency = days === 1 ? "Hər 8 saatdan bir" : "Hər 8 saatdan bir · gündə 3 dəfə";
    return `Elanınız ana səhifənin «Son elanlar» bölməsində önə çəkilir. Axtarışda «Ən yenilər» seçiləndə də yuxarı qalxa bilər.\n${frequency} · cəmi ${days * 3} dəfə`;
  }
  const extra = bonus === 1 || bonus === 2
    ? " Hər " + (24 / bonus) + " saatdan bir irəli çəkilir · cəmi " + days * bonus + " dəfə." : "";
  if (service === "premium") {
    return `Elanınız ${days} gün ana səhifədə «Premium» və «VIP» bölmələrində, uyğun axtarışlarda isə «VIP» bölməsində görünür.` + extra;
  }
  if (service === "urgent") {
    return `Elanınız ${days} gün ana səhifədə və uyğun axtarışlarda «Təcili» bölməsində görünür. Avtomatik irəli çəkilmir.`;
  }
  return `Elanınız ${days} gün ana səhifədə və uyğun axtarışlarda «${promotionLabels[service]}» bölməsində görünür.` + extra;
}
