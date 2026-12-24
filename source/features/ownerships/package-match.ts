import catalog from "./package-catalog.json";
import { serviceRate, priceTiers } from "./package-pricing";

export const periods = [30, 60, 90, 180];
export const { plans, features } = catalog;
export const services = catalog.services.map(item => ({ ...item, id: item.ids[0] }));
export const directions = [...new Set(services.map(s => s.direction))];
export type PackageQuote = ReturnType<typeof packageQuotes>[number];

function tierOffer(tier: number, index: number) {
  const plan = plans[tier];
  const discount = plan.rates[index];
  // Catalog capacity is per 30 days. Issue one quota for the entire term.
  const cycles = periods[index] / 30;
  const ads = plan.ads * cycles;
  const standardPrice = plan.price * cycles;
  const total = Math.round(standardPrice * (100 - discount) / 100);
  const eligible = features.filter(feature => feature.tier <= tier);
  const items = services.flatMap(service => {
    const members = eligible.filter(feature => service.ids.includes(feature.id));
    if (!members.length) return [];
    const levels: Record<number, string | undefined> = service.levels ?? {};
    const level = members.map(feature => levels[feature.id]).filter(Boolean).at(-1);
    const rate = serviceRate(members.map(feature => feature.price), !!service.levels);
    const name = service.id === 19 && members.length === 1 ? "Dəstək" : service.name;
    return [{ ...service, name, members, level, rate }];
  });
  const base = Math.round(plan.basePrice * cycles * (100 - discount) / 100);
  return { ads, standardPrice, total, discount, eligible, items, base };
}

const monthly = priceTiers(plans.map((_, tier) => tierOffer(tier, 0)));
const allocations = periods.map((_, index) => {
  const offers = plans.map((_, tier) => tierOffer(tier, index));
  const prices = index ? priceTiers(offers, monthly) : monthly;
  return offers.map((offer, tier) => {
    // Number services in display order only after price allocation. The numbering
    // is shared by the offer, preview, checkout and account views.
    const items = offer.items.map(item => ({
      ...item, expanded: item.members.some(feature => feature.tier === tier),
    })).sort((a, b) => Number(a.expanded) - Number(b.expanded))
      .map((item, index) => ({ ...item, position: index + 1 }));
    return { ...offer, items, prices: prices[tier] };
  });
});

// The catalog is the sole source of entitlements, price and advertising credit.
export function packageQuotes(days: number) {
  const index = periods.indexOf(days);
  if (index < 0) throw new RangeError("Invalid package period");
  return allocations[index].map((quote, tier) => ({
    ...plans[tier], ...quote, tier, days, price: quote.total, credit: quote.standardPrice,
    ids: new Set(quote.eligible.map(feature => feature.id)),
    count: quote.items.length,
  }));
}

export function packageDifference(lower: PackageQuote, higher: PackageQuote) {
  const changes = higher.items.flatMap(item => {
    const previous = lower.items.find(s => s.id === item.id);
    const amount = higher.prices.get(item.id)! - (previous ? lower.prices.get(item.id)! : 0);
    if (!amount) return [];
    const added = item.members.filter(f => !previous?.members.some(member => member.id === f.id));
    return [{ label: item.name, amount, from: previous?.level ?? (previous ? "Əsas imkanlar" : "Daxil deyil"),
      to: item.level ?? (previous ? added.map(f => f.name).join(", ") : "Daxildir") }];
  });
  return { difference: higher.price - lower.price, capacity: higher.base - lower.base, changes,
    standard: higher.total - lower.total };
}

export { bestPackage } from "./package-advice";
