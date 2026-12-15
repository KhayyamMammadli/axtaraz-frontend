import { discoveryDetails } from "./discovery-details";
import { topics } from "./discovery-topics";
import { propertyExtras } from "./property-extras";
import { technicalFields } from "./technical-fields";
import type { SearchFilters } from "./api";
import type { Listing } from "@/features/listings/data";
import { normalizeCatalogText } from "./catalog-option-matching";

export type DiscoveryField = {
  categories: number[];
  id: string;
  label: string;
  choices?: Record<string, [string, RegExp]>;
  measure?: RegExp;
  unit?: string;
  integer?: boolean;
  primary?: boolean;
};

const topicFields: DiscoveryField[] = [...new Set(topics.map(topic => topic[1]))].map(category => ({
  id: "topic", label: "Bölmə", categories: [category], primary: true,
  choices: Object.fromEntries(topics.filter(topic => topic[1] === category)
    .map(([, , key, label, pattern]) => [key, [label, pattern]])),
}));

const fields = [...topicFields, ...propertyExtras, ...technicalFields, ...discoveryDetails];

export function discoveryFields(category?: string) {
  return fields.filter(field => field.categories.includes(Number(category ?? 0)));
}

const local = (key: string) => key.startsWith("dx_");

export function hasDiscoveryFilters(filters: SearchFilters) {
  return Object.keys(filters.attrs ?? {}).some(local) || Object.keys(filters.ranges ?? {}).some(local);
}

export function withoutDiscoveryFilters(filters: SearchFilters): SearchFilters {
  if (!hasDiscoveryFilters(filters)) return filters;
  return {
    ...filters,
    attrs: Object.fromEntries(Object.entries(filters.attrs ?? {}).filter(([id]) => !local(id))),
    ranges: Object.fromEntries(Object.entries(filters.ranges ?? {}).filter(([id]) => !local(id))),
  };
}

export function matchesDiscovery(item: Pick<Listing, "title" | "description" | "adType" | "priceAmount">, filters: SearchFilters) {
  if (!hasDiscoveryFilters(filters)) return true;
  const text = normalizeCatalogText(`${item.title}. ${item.description ?? ""}`);
  return discoveryFields(filters.categoryId).every(field => {
    const key = `dx_${field.id}`;
    const selected = filters.attrs?.[key];
    if (key === "dx_topic" && selected?.includes("free") && (item.adType !== "offer" || Number(item.priceAmount) > 0)) return false;
    if (selected?.length) return selected.some(value => field.choices?.[value]?.[1].test(text) === true);
    const range = filters.ranges?.[key];
    if (!range || !field.measure) return true;
    const value = text.match(field.measure)?.[1]?.replace(",", ".");
    return value !== undefined && Number(value) >= Number(range.min ?? 0) && Number(value) <= Number(range.max ?? Infinity);
  });
}
