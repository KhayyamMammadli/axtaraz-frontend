import type { BusinessPackage } from "@/features/payments/api";

export type BusinessPackageTier = "start" | "business" | "premium";
type PackageLook = { tier?: BusinessPackageTier; color: string };
type Feature = BusinessPackage["features"][number];

const brand = "var(--brand-logo)";
const looks: Record<BusinessPackageTier, PackageLook> = {
  start: { tier: "start", color: brand },
  business: { tier: "business", color: brand },
  premium: { tier: "premium", color: brand },
};

export function findBusinessPackageLook(name?: string | null) {
  const key = name?.trim().toLowerCase();
  return key && Object.hasOwn(looks, key) ? looks[key as BusinessPackageTier] : undefined;
}

export function businessPlanLook(plan: Pick<BusinessPackage, "slug" | "level">): PackageLook {
  return findBusinessPackageLook(plan.slug) ?? findBusinessPackageLook(plan.level) ?? { color: brand };
}

export function planPrice(plan: BusinessPackage | undefined, days: number) {
  return plan?.prices.find(price => price.days === days)?.price;
}

export function enabledFeatures(plan: BusinessPackage) {
  return plan.features.filter(feature => feature.value_type !== "boolean" || feature.value === "1");
}

// Some responses include the full parent feature list with inherited=false.
// A changed limit or a different support level still counts as a difference.
export function includesBenefit(plan: BusinessPackage, feature: Feature) {
  return plan.features.some(item => item.key === feature.key && item.value === feature.value);
}

export function planDifferences(plan: BusinessPackage, parent?: BusinessPackage) {
  return enabledFeatures(plan).filter(feature => !parent || !includesBenefit(parent, feature));
}

// Only the comparison is calculated here. The actual charge always comes from the API.
export function priceComparison(plan: BusinessPackage, days: number) {
  const total = Number(planPrice(plan, days));
  const base = Number(planPrice(plan, 30));
  if (days <= 30 || days % 30 || !Number.isFinite(total) || !Number.isFinite(base)) return;
  const periods = days / 30;
  const savings = Math.round(base * 100) * periods - Math.round(total * 100);
  if (savings > 0) return { savings: savings / 100, perPeriod: total / periods };
}
