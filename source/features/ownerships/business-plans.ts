import type { BusinessPackage } from "@/features/payments/api";

/**
 * Only the look of a package card (color, icon, badge) lives here, by the package slug. The packages themselves,
 * their prices per period and their features (with the ones inherited from the parent packages) come from the API:
 * useBusinessPackages().
 */
const looks: Record<string, { color: string; icon: string; badge?: string }> = {
  start: { color: "#23c297", icon: "" },
  business: { color: "#ff1c2b", icon: "", badge: "ƏN ÇOX SEÇİLƏN" },
  premium: { color: "#7135ff", icon: "", badge: "MAKSİMUM GÖRÜNÜRLÜK" },
};

export function businessPlanLook(plan: Pick<BusinessPackage, "slug" | "level">) {
  return looks[plan.slug] ?? looks[plan.level] ?? { color: "#2f6bff", icon: "" };
}

/** Price of a package for a period exactly as the server sent it ("49.00"); undefined: the period is not sold */
export function planPrice(plan: BusinessPackage | undefined, days: number) {
  return plan?.prices.find(price => price.days === days)?.price;
}
