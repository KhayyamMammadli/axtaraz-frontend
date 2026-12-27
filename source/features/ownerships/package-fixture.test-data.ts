import type { BusinessPackage } from "../payments/api";

const ladder: [string, string, string, Record<string, string>][] = [
  ["start", "Start", "39.00", { listings: "30", gallery: "15" }],
  ["plus", "Plus", "79.00", { listings: "100", gallery: "30", faq: "1", videos: "1", reviews: "1" }],
  ["pro", "Pro", "159.00", { listings: "300", gallery: "50", branches: "3", team: "1", menu_order: "1" }],
  ["business", "Biznes", "329.00", { listings: "1000", gallery: "70", branches: "5", ad_links: "1" }],
];
/** Packages as the API lists them: every one has the features of the smaller ones */
export const packages: BusinessPackage[] = ladder.map(([slug, title, price], index) => {
  const values = Object.assign({}, ...ladder.slice(0, index + 1).map(item => item[3])) as Record<string, string>;
  return { id: index + 1, slug, title, level: "simple", parent_id: index || null, notice: null,
    prices: [{ days: 30, price }, { days: 90, price: (Number(price) * 2.5).toFixed(2) }],
    features: Object.entries(values).map(([key, value], id) => ({ feature_id: id + 1, key, title: key,
      value_type: ["listings", "gallery", "branches"].includes(key) ? "number" as const : "boolean" as const, value, explain: null, inherited: false })) };
});
