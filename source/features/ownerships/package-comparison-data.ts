import { directions, features, services, type PackageQuote } from "./package-match";

export type ComparisonValue = number | string | boolean;
export type ComparisonRow = {
  label: string;
  values: ComparisonValue[];
  position?: number;
  note?: string;
};

const featureNames = new Map(features.map(item => [item.id, item.name]));

export function priceDifference(plans: PackageQuote[], selected: PackageQuote): ComparisonRow {
  return {
    label: "Qiymət fərqi",
    values: plans.map(plan => {
      if (plan.slug === selected.slug) return "Seçiminiz";
      const difference = plan.price - selected.price;
      return (difference > 0 ? "+" : "") + difference + " ₼";
    }),
  };
}

export function comparisonPartner(quotes: PackageQuote[], selected: PackageQuote, preferred?: string) {
  const other = quotes.find(plan => plan.slug === preferred && plan.slug !== selected.slug);
  const index = quotes.findIndex(plan => plan.slug === selected.slug);
  return other ?? quotes[index + 1] ?? quotes[index - 1];
}

export function hasDifference({ values }: ComparisonRow) {
  return values.some(value => value !== values[0]);
}

export function serviceGroups(plans: PackageQuote[], differences: boolean) {
  const columns = plans.map(plan => new Map(plan.items.map(item => [item.id, item])));
  const rows = services.map((service, index) => ({
    position: index + 1,
    direction: service.direction,
    features: service.ids.length < 2 ? [] : service.ids.map(id => ({
      label: featureNames.get(id)!,
      values: plans.map(plan => plan.ids.has(id)),
    })).filter(row => !differences || hasDifference(row)),
    label: service.name,
    values: columns.map(column => {
      const item = column.get(service.id);
      if (!item) return false;
      return item.level || (item.members.length > 1 ? item.members.length + " funksiya" : true);
    }),
  }));
  return directions.map(title => ({
    title,
    rows: rows.filter(row => row.direction === title && (!differences || hasDifference(row) || row.features.length > 0)),
  })).filter(group => group.rows.length);
}
