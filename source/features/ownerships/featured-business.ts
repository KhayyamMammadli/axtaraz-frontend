import type { Ownership } from "./api";
import { findBusinessPackageLook } from "./business-plans";

export function activeBusinessTier(business: Ownership) {
  const plan = business.package;
  if (plan && plan.status !== "active") return undefined;
  return (findBusinessPackageLook(plan?.title) ?? findBusinessPackageLook(business.level))?.tier;
}

export function isFeaturedBusiness(business: Ownership) {
  return business.status === "active"
    && (business.recommended === true || business.recommended === 1 || activeBusinessTier(business) === "premium");
}
