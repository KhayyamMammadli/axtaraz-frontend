export const SELLER_TYPES = { business: "Biznes", individual: "Fərdi" } as const;

export type SellerType = keyof typeof SELLER_TYPES;

export function isSellerType(value: string | undefined): value is SellerType {
  return value !== undefined && Object.hasOwn(SELLER_TYPES, value);
}
