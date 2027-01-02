import type { AnnouncementService } from "../payments/api";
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

export function serviceOption(rows: AnnouncementService[], type: Promotion, days: PromotionDays) {
  const matches = rows.flatMap(row => row?.type === type && Array.isArray(row.options)
    ? row.options.filter(item => item?.days === days) : []);
  const item = matches[0];
  if (matches.length !== 1 || !isPromotion(type) || !isPromotionDays(days) ||
    !Number.isSafeInteger(item.id) || item.id <= 0 || !Number.isSafeInteger(item.amount) ||
    item.amount <= 0 || !/^\d+(?:\.\d{1,2})?$/.test(item.amount_azn) ||
    Math.round(Number(item.amount_azn) * 100) !== item.amount) return;
  return item;
}

// A string is a legacy one-service draft or reminder.
export type PromotionChoice = Promotion | Promotion[];
const order: Promotion[] = ["urgent", "vip", "premium", "bump"];

export function selectedServices(value: unknown): Promotion[] {
  if (isPromotion(value)) return [value];
  if (!Array.isArray(value) || !value.every(isPromotion) || new Set(value).size !== value.length ||
    (value.includes("vip") && value.includes("premium"))) return [];
  return order.filter(type => value.includes(type));
}

export function toggleService(current: Promotion[], type: Promotion): Promotion[] {
  if (current.includes(type)) return current.filter(item => item !== type);
  // Premium already has the VIP placement. Never downgrade it by adding VIP last.
  if (type === "vip" && current.includes("premium")) return current;
  const others = type === "premium" ? current.filter(item => item !== "vip") : current;
  return selectedServices([...others, type]);
}

export function choiceLabel(value: PromotionChoice) {
  return selectedServices(value).map(type => promotionLabels[type]).join(" + ");
}

// A rolling deployment can leave older payment endpoints serving single-service tariffs.
export function supportsBundle(rows: AnnouncementService[]) {
  return rows.length > 0 && rows.every(row => row.supports_bundle === true);
}

// Estimate for a new listing. The server accounts for active promotions and credit.
export function promotionEstimate(rows: AnnouncementService[], selection: Promotion[], days: PromotionDays, discount = 0) {
  const tier = selection.find(type => type === "vip" || type === "premium");
  const bonus = tier ? rows.find(row => row.type === tier)?.bonus_per_day ?? 0 : 0;
  const included = Math.min(2, Math.max(0, bonus)) * days;
  const items = selectedServices(selection).map(type => {
    const rate = serviceOption(rows, type, days);
    const price = Math.round(promotionPrice(rate?.amount ?? 0, discount).price * 100);
    const net = type === "bump" ? Math.round(price * (days * 3 - included) / (days * 3)) : price;
    return { type, id: rate?.id, net };
  });
  return {
    ids: items.flatMap(item => item.id ? [item.id] : []),
    ready: items.length > 0 && (items.length === 1 || supportsBundle(rows)) && items.every(item => item.id != null),
    total: items.reduce((sum, item) => sum + item.net, 0) / 100,
    items, included,
  };
}
