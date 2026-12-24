export const listingLevelLabels = { premium: "Premium", vip: "VIP", urgent: "Təcili" };
export type ListingLevel = keyof typeof listingLevelLabels;

export function isListingLevel(value?: unknown): value is ListingLevel {
  return value === "premium" || value === "vip" || value === "urgent";
}

export const serviceDescriptions = {
  urgent: "Qırmızı şimşək nişanı elanın təcili olduğunu bildirir. Elan «Təcili» bölməsində də görünür.",
  vip: "Elan ana səhifənin «VIP» bölməsində görünür. Qızılı almaz nişanı onu siyahıda fərqləndirir.",
  premium: "Elan ana səhifə açılarkən ilk göstərilən «Premium» bölməsində yer alır. Kartda qızılı tac görünür.",
} satisfies Record<ListingLevel, string>;
