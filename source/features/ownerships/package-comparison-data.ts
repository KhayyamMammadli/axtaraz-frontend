import { manat, type PackageQuote } from "./package-match";

export type ComparisonValue = number | string | boolean;
export type ComparisonRow = {
  label: string;
  values: ComparisonValue[];
  position?: number;
};

export function priceDifference(plans: PackageQuote[], selected: PackageQuote): ComparisonRow {
  return {
    label: "Qiymət fərqi",
    values: plans.map(plan => {
      if (plan.slug === selected.slug) return "Seçiminiz";
      const difference = Math.round((plan.price - selected.price) * 100) / 100;
      return (difference > 0 ? "+" : "") + manat(difference);
    }),
  };
}

export function comparisonPartner(quotes: PackageQuote[], selected: PackageQuote, preferred?: string) {
  const other = quotes.find(plan => plan.slug === preferred && plan.slug !== selected.slug);
  const index = quotes.findIndex(plan => plan.slug === selected.slug);
  return other ?? quotes[index + 1] ?? quotes[index - 1] ?? selected;
}

export function hasDifference({ values }: ComparisonRow) {
  return values.some(value => value !== values[0]);
}

export function serviceGroups(plans: PackageQuote[], differences: boolean) {
  const services = plans[0]?.services ?? [];
  const columns = plans.map(plan => new Map(plan.items.map(item => [item.id, item])));
  const rows = services.map((service, index) => ({
    position: index + 1,
    direction: service.direction,
    features: service.members.length < 2 ? [] : service.members.map(feature => ({
      label: feature.name,
      values: plans.map(plan => plan.ids.has(feature.id)),
    })).filter(row => !differences || hasDifference(row)),
    label: service.name,
    values: columns.map(column => {
      const item = column.get(service.id);
      if (!item) return false;
      return item.level || (item.members.length > 1 ? item.members.length + " funksiya" : true);
    }),
  }));
  return [...new Set(services.map(service => service.direction))].map(title => ({
    title,
    rows: rows.filter(row => row.direction === title && (!differences || hasDifference(row) || row.features.length > 0)),
  })).filter(group => group.rows.length);
}
