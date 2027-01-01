import { useEffect, useState } from "react";
import { loadBusinessPackages } from "../payments/api";
import { loadAccountBusiness, type AccountBusiness } from "./business-plans";
import { listingAllowance } from "./listing-allowance";
import { serviceTime } from "../listings/service-time";
// Estimates only. Checkout always uses the authenticated API quote.
const discounts = new Map(Object.entries({ start: 12, plus: 17, pro: 22, business: 28, premium: 33, enterprise: 38 }));

type Membership = AccountBusiness["package"];
const planByName = (value?: string | null) => {
  if (typeof value !== "string") return;
  const slug = value.toLowerCase().trim().replace(/ paketi$/, "");
  const adDiscount = discounts.get(slug);
  if (adDiscount !== undefined) return { slug, name: slug[0].toUpperCase() + slug.slice(1), adDiscount };
};

export function activeAdPlan(pkg: Membership, now = Date.now()) {
  if (pkg?.status !== "active") return;
  if (pkg.ends_at != null && !(serviceTime(pkg.ends_at) > now)) return;
  return planByName(pkg.slug) ?? planByName(pkg.title);
}

async function readBusiness(id: number, signal: AbortSignal) {
  const row = await loadAccountBusiness(id, signal);
  const pkg = row.package;
  // Older responses sometimes only identify the package by its server ID.
  if (pkg?.status === "active" && pkg.id && !planByName(pkg.slug) && !planByName(pkg.title)) {
    const plans = await loadBusinessPackages(signal).catch(() => []);
    const plan = plans.find(item => item.id === pkg.id);
    if (plan) return { ...row, package: { ...pkg, title: plan.title, slug: plan.slug } };
  }
  return row;
}

// Share the same account response between the quota and the advertising estimate.
export function useListingBusiness(id?: number, customerId?: number | null) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ key: string; row?: AccountBusiness }>();
  const key = id ? [customerId, id, attempt].join(":") : "";
  useEffect(() => {
    if (!id) { setResult(undefined); return; }
    const controller = new AbortController();
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(6500)]);
    readBusiness(id, signal).then(row => {
      if (!controller.signal.aborted) setResult({ key, row });
    }).catch(() => {
      if (!controller.signal.aborted) setResult({ key });
    });
    return () => controller.abort();
  }, [id, key]);

  const loading = !!id && key !== result?.key;
  const row = id && result?.key === key ? result.row : undefined;
  const pkg = row?.package;
  useEffect(() => {
    if (!id) return;
    const refresh = () => setAttempt(n => n + 1);
    const remaining = serviceTime(pkg?.ends_at) - Date.now();
    const timer = pkg?.status === "active" && remaining > 0 && remaining <= 2147483647
      ? window.setTimeout(refresh, remaining + 1) : undefined;
    window.addEventListener("focus", refresh);
    return () => { window.clearTimeout(timer); window.removeEventListener("focus", refresh); };
  }, [id, pkg]);
  return {
    plan: activeAdPlan(pkg), loading,
    unknown: !!id && !loading && (!row || (pkg?.status === "active" && !activeAdPlan(pkg) &&
      !(serviceTime(pkg.ends_at) <= Date.now()))),
    remaining: row ? listingAllowance(row) : undefined,
    retry: () => setAttempt(n => n + 1),
  };
}
