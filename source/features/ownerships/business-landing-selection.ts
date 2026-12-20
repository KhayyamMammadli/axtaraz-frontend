import type { BusinessPackage } from "@/features/payments/api";
import { businessPlanLook } from "./business-plans";

export type BusinessSelection = { initialPlan: string; initialPeriod: number };
export type PackageParams = { package?: string | string[]; period?: string | string[] };

export type ExampleParams = PackageParams & { from?: string | string[]; compare?: string | string[] };
export type ExampleSelection = BusinessSelection & { comparing: boolean };

export function readExampleSelection(params: ExampleParams): ExampleSelection | undefined {
  if (params.from !== "business-create") return;
  return { ...readBusinessSelection(params), comparing: params.compare === "1" };
}

export function exampleQuery({ initialPlan, initialPeriod, comparing }: ExampleSelection) {
  const params = new URLSearchParams({ from: "business-create", package: initialPlan, period: String(initialPeriod) });
  if (comparing) params.set("compare", "1");
  return params;
}

export function presentationHref({ initialPlan, initialPeriod, comparing }: ExampleSelection) {
  return businessSelectionHref(initialPlan, initialPeriod) + (comparing ? "&compare=1" : "");
}

export function readBusinessSelection(params: PackageParams): BusinessSelection {
  const plan = params.package;
  const period = params.period;
  return {
    initialPlan: typeof plan === "string" && /^[a-z0-9_-]{1,100}$/i.test(plan) ? plan : "business",
    initialPeriod: typeof period === "string" && /^[1-9]\d{0,4}$/.test(period) ? Number(period) : 30,
  };
}

export function businessSelectionHref(plan: string, days: number, details = false) {
  const query = new URLSearchParams({ package: plan, period: String(days) });
  return "/ownerships/create" + (details ? "/details" : "") + "?" + query;
}

export function planName(plan: BusinessPackage) {
  const { tier } = businessPlanLook(plan);
  return tier ? { start: "Start", business: "Biznes", premium: "Premium" }[tier] : plan.title;
}
