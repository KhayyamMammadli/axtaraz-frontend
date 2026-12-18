import type { Listing } from "@/features/listings/data";
import type { SearchFacet, SearchFilters } from "./api";
import type { CatalogFilter } from "./catalog-filters";
import { attributeFilterKey, filtersToQuery, parseFilters, rangeFilterKey, searchParamsRecord } from "./filter-url";
import { discoveryFields } from "./discovery-filters";
import { lostItemFields } from "./lost-item-filters";
import { isJobCategory } from "./price-range";
import { getServiceFilterFields, OTHER_SERVICES_CATEGORY } from "./service-filters";
import { getPropertyFilterFields } from "./property-filter-fields";
import { getTransportFilterFields } from "./transport-filter-fields";
import { getElectronicsFilterFields } from "./electronics-filters";

// A global query can match unrelated categories. Only advertise an indexed
// attribute if there is evidence for it on a result, or it is already active.
export function applicableFacets(facets: SearchFacet[], items: Listing[], filters: SearchFilters) {
  const supported = new Set(items.flatMap(item => Object.keys(item.formFieldValues ?? {})));
  return facets.filter(facet => supported.has(String(facet.id))
    || filters.attrs?.[facet.id]?.length || filters.ranges?.[facet.id]);
}

export type Recovery = { label: string; query: string; removed?: "tel_digits" | "tel_prefix" };
const names: Record<string, string> = {
  price_from: "Minimum qiymət", price_to: "Maksimum qiymət", location: "Bölgə", metro: "Metro",
  type: "Elan növü", audio_type: "Məhsul növü", seller: "Satıcı növü", plate_region: "Region kodu",
  plate_series: "Seriya", plate_series_second: "İkinci hərf", plate_serial: "Son rəqəmlər",
  tel_prefix: "Prefiks", tel_digits: "Nömrə",
};

// The same parser powers results, shared URLs and recovery. Re-serializing after
// a removal prevents orphaned options from coming back with a different parent.
function canonicalQuery(params: URLSearchParams) {
  return filtersToQuery(params, parseFilters(searchParamsRecord(params)));
}

export function recoveryOptions(current: URLSearchParams, catalog: readonly CatalogFilter[] = []): Recovery[] {
  const params = new URLSearchParams(canonicalQuery(current));
  params.delete("page");
  const category = params.get("category") ?? undefined;
  const labels = new Map<string, string>();
  for (const item of [...getPropertyFilterFields(category), ...getTransportFilterFields(category),
    ...getElectronicsFilterFields(category), ...getServiceFilterFields(category), ...lostItemFields]) {
    labels.set(String(item.id), item.label);
  }
  for (const item of discoveryFields(category)) labels.set("dx_" + item.id, item.label);
  if (category === OTHER_SERVICES_CATEGORY) labels.set("dx_topic", "Xidmətin növü");
  // The same control can be addressed by its form key or an older index ID.
  for (const item of catalog) {
    labels.set(item.id, item.label);
    if (item.native !== undefined) labels.set(String(item.native), item.label);
  }
  const choices: Recovery[] = [];
  for (const key of new Set(params.keys())) {
    const field = attributeFilterKey.exec(key)?.[1] ?? rangeFilterKey.exec(key)?.[1];
    if (!field && !Object.hasOwn(names, key)) continue;
    const next = new URLSearchParams(params);
    next.delete(key);
    if (key === "location") next.delete("metro");
    let label = names[key] ?? labels.get(field ?? "") ?? "Seçilmiş filtr";
    if (isJobCategory(category) && (key === "price_from" || key === "price_to")) {
      label = key === "price_from" ? "Minimum maaş" : "Maksimum maaş";
    }
    const choice: Recovery = { label, query: canonicalQuery(next) };
    if (key === "tel_digits" || key === "tel_prefix") choice.removed = key;
    choices.push(choice);
  }
  return choices;
}
