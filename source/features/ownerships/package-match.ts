import type { BusinessPackage } from "@/features/payments/api";
import catalog from "./package-catalog.json";

export type PackageFeature = {
  id: number; key: string; name: string; benefit: string;
  example?: string; measure?: string; when?: string; highlights?: { title: string; text: string }[];
};
export type PackageService = { id: number; name: string; direction: string; members: PackageFeature[]; levels?: Partial<Record<string, string>> };

/** Numbers shown on their own lines, not as a service */
const capacities = new Set(["listings", "gallery", "support", "branches"]);
const promotion = "Öndə görünmək";
const texts = new Map(catalog.plans.map(plan => [plan.slug, plan]));
const known: PackageFeature[] = catalog.features;

function featureValue(plan: BusinessPackage, key: string) {
  const [name, value] = key.split(":");
  const feature = plan.features.find(item => item.key === name);
  if (!feature || !feature.value || (feature.value_type !== "text" && Number(feature.value) < 1)) return;
  return !value || feature.value === value ? feature.value : undefined;
}

/**
 * Services of the packages: the texts are in package-catalog.json, what a package gives comes from the API.
 * A feature added in the panel without a text here is shown with its own title.
 */
export function packageServices(plans: BusinessPackage[]): PackageService[] {
  const byId = new Map(known.map(feature => [feature.id, feature]));
  const services: PackageService[] = catalog.services.map(service => ({
    id: service.ids[0], name: service.name, direction: service.direction, levels: "levels" in service ? service.levels as Partial<Record<string, string>> : undefined,
    members: service.ids.flatMap(id => byId.get(id) ?? []),
  }));
  const keys = new Set(known.map(feature => feature.key));
  for (const plan of plans) for (const feature of plan.features) {
    if (keys.has(feature.key) || capacities.has(feature.key)) continue;
    keys.add(feature.key);
    const id = 1000 + feature.feature_id;
    services.push({ id, name: feature.title, direction: promotion, members: [{ id, key: feature.key, name: feature.title, benefit: feature.explain || feature.title }] });
  }
  return services.filter(service => plans.some(plan => service.members.some(feature => featureValue(plan, feature.key))));
}

export function packagePeriods(plans: BusinessPackage[]) {
  return [...new Set(plans.flatMap(plan => plan.prices.map(price => price.days)))].sort((a, b) => a - b);
}

/** Packages with a price for the period, from the cheapest one. Prices, limits and features are the ones of the API. */
export function packageQuotes(plans: BusinessPackage[], days: number) {
  const services = packageServices(plans);
  const priced = plans.flatMap(source => {
    const price = Number(source.prices.find(item => item.days === days)?.price);
    return price > 0 ? [{ source, price }] : [];
  }).sort((a, b) => a.price - b.price);
  let below = new Set<number>();
  return priced.map(({ source, price }, tier) => {
    const monthly = Number(source.prices.find(item => item.days === 30)?.price);
    const standardPrice = monthly > 0 && days % 30 === 0 ? Math.max(price, Math.round(monthly * 100) * (days / 30) / 100) : price;
    const lower = below;
    const items = services.flatMap(service => {
      const members = service.members.filter(feature => featureValue(source, feature.key));
      if (!members.length) return [];
      const level = members.map(feature => service.levels?.[feature.id]).filter(Boolean).at(-1);
      return [{ ...service, members, level, added: members.filter(feature => !lower.has(feature.id)).length }];
    }).sort((a, b) => Number(a.added > 0) - Number(b.added > 0)).map((item, index) => ({ ...item, position: index + 1 }));
    const eligible = items.flatMap(item => item.members);
    const ids = new Set(eligible.map(feature => feature.id));
    below = ids;
    const text = texts.get(source.slug);
    const number = (key: string) => Number(featureValue(source, key) ?? 0);
    return {
      source, id: source.id, slug: source.slug, name: source.title, notice: source.notice, tier, days, price, standardPrice,
      discount: Math.round((standardPrice - price) * 100 / standardPrice),
      ads: number("listings"), gallery: number("gallery"), branches: number("branches"),
      items, eligible, ids, lower, count: items.length, services,
      headline: text?.headline ?? source.title, highlights: text?.highlights ?? [],
      who: text?.who, goal: text?.goal, example: text?.example, examples: text?.examples, measure: text?.measure,
    };
  });
}

export type PackageQuote = ReturnType<typeof packageQuotes>[number];

export function manat(amount: number) {
  return (Number.isInteger(amount) ? amount : amount.toFixed(2)) + " ₼";
}

export function capacityLabels(plan: Pick<PackageQuote, "ads" | "gallery" | "branches">) {
  return [plan.ads && plan.ads + " elan", plan.gallery && plan.gallery + " qalereya şəkli", plan.branches && plan.branches + " filial"].filter(Boolean);
}
