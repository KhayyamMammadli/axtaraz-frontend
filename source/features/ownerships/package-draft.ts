import { businessSelectionHref, type BusinessSelection } from "./business-landing-selection";
import { packageQuotes, periods, plans, features } from "./package-match";

export const trialOffer = "v1";

export function offerHref(slug: string, days: number, details = true) {
  return businessSelectionHref(slug, days, details) + "&offer=" + trialOffer;
}

// Old links and saved drafts may contain exchanges. Keep the tier and term
// but always rebuild the fixed bundle, even when a legacy link includes prices.
export function readOffer({ initialPlan, initialPeriod, offer }: BusinessSelection) {
  if (typeof offer !== "string" || offer.length > 256 || !/^v1(?:\.[1-9]\d?)*(?:\.a(?:\.[1-9]\d?)+)?$/.test(offer)) return;
  const index = plans.findIndex(plan => plan.slug === initialPlan);
  if (index < 0 || !periods.includes(initialPeriod)) return;
  const [minus, plus] = offer.split(".a.");
  const ids = minus.split(".").slice(1).map(Number);
  const added = plus ? plus.split(".").map(Number) : [];
  const all = [...ids,...added];
  if (new Set(all).size !== all.length || all.some(id => !features.some(s => s.id === id))) return;
  return { plan: packageQuotes(initialPeriod)[index], back: offerHref(initialPlan, initialPeriod, false) };
}

export type DraftOffer = NonNullable<ReturnType<typeof readOffer>>;
