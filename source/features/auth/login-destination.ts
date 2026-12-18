import { AD_TYPE_VALUES } from "@/features/listings/ad-types";

const editDestination = new RegExp(`^/ad/create\?type=(?:${AD_TYPE_VALUES.join("|")})&edit=[1-9]\d*$`);

export function loginDestination(next: string | null) {
  return next && (
    /^\/messages(?:\?(?:meta_id=[1-9]\d*|product_id=[1-9]\d*(?:&product_slug=[^&#]+)?|business_id=[1-9]\d*|view=support(?:&ticket=(?:new|[1-9]\d*))?))?$/.test(next) ||
    editDestination.test(next)
  ) ? next : "/account/listings";
}
