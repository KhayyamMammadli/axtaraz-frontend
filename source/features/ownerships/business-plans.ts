import type { BusinessPackage } from "@/features/payments/api";

export type BusinessPackageTier = "start" | "business" | "premium";
type PackageLook = { tier?: BusinessPackageTier; color: string; badge?: string };

/**
 * The package presentation lives here, keyed by package slug or level. The packages themselves,
 * their prices per period and their features (with the ones inherited from the parent packages) come from the API:
 * useBusinessPackages().
 */
const looks: Record<BusinessPackageTier, PackageLook> = {
  start: { tier: "start", color: "#23c297" },
  business: { tier: "business", color: "#ff1c2b", badge: "ƏN ÇOX SEÇİLƏN" },
  premium: { tier: "premium", color: "#7135ff", badge: "MAKSİMUM GÖRÜNÜRLÜK" },
};

export function findBusinessPackageLook(name?: string | null): PackageLook | undefined {
  const key = name?.trim().toLowerCase();
  return key && Object.hasOwn(looks, key) ? looks[key as BusinessPackageTier] : undefined;
}

export function businessPlanLook(plan: Pick<BusinessPackage, "slug" | "level">): PackageLook {
  return findBusinessPackageLook(plan.slug) ?? findBusinessPackageLook(plan.level) ?? { color: "#2f6bff" };
}

/** Price of a package for a period exactly as the server sent it ("49.00"); undefined: the period is not sold */
export function planPrice(plan: BusinessPackage | undefined, days: number) {
  return plan?.prices.find(price => price.days === days)?.price;
}
