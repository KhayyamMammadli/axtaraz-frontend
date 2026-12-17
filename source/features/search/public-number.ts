import type { ListingProduct } from "@/features/listings/api";
import { MOBILE_NUMBER_FIELD, MOBILE_NUMBERS_CATEGORY, mobileNumberFromListing } from "@/features/listings/mobile-numbers";

// The item for sale is public. Never index a seller's contact telephone.
export function publicNumber(row: ListingProduct) {
  if (String(row.category_id ?? row.category?.id) !== MOBILE_NUMBERS_CATEGORY) return;
  let sold: number | string | undefined;
  for (const fields of [row.params?.fields, row.fields]) {
    if (!Array.isArray(fields)) continue;
    for (const field of fields) {
      if (Number(field?.field_id) === MOBILE_NUMBER_FIELD) sold = field.value;
    }
  }
  return mobileNumberFromListing(row.title, sold);
}
