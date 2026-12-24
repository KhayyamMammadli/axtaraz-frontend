import type { Ownership } from "./api";

export function offersSubdomain(tier?: string | null) {
  const key = tier?.trim().toLowerCase();
  return key === "premium" || key === "enterprise";
}

export function activeSubdomainPlan(plan: Ownership["package"]) {
  if (plan?.status !== "active" || !offersSubdomain(plan.title)) return false;
  return !plan.ends_at || Date.parse(plan.ends_at) > Date.now();
}

// External websites are independent of the hosted business page.
export function businessWebsite(business: Pick<Ownership, "package" | "website" | "url">) {
  return business.website?.trim() || (activeSubdomainPlan(business.package) ? business.url : undefined);
}
