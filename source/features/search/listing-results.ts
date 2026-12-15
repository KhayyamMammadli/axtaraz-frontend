import { cache } from "react";
import { getLocalSamples } from "./local-samples";
import { searchScore } from "./search-relevance";
import { hasDiscoveryFilters, withoutDiscoveryFilters, matchesDiscovery } from "./discovery-filters";
import { catalogFilters, catalogMatcher, hasCatalogSelection, withoutCatalogFilters } from "./catalog-filters";
import { LOST_ITEMS, usesCatalogForm } from "./catalog-scope";
import { listProducts } from "@/features/listings/listing-api";
import type { Listing } from "@/features/listings/data";
import { getPublicPlaces } from "@/features/listings/places-api";
import { getListingCategoryPath } from "@/features/listings/catalog-api";
import { REAL_ESTATE_CATEGORY } from "@/features/listings/catalog-tree";
import { getListingFieldOptions } from "@/features/listings/edit-api";
import { parsePastedPlate, plateFromListing, plateMatches, plateNumberText, REGISTRATION_PLATES_CATEGORY } from "@/features/listings/registration-plates";
import { MOBILE_NUMBERS_CATEGORY, mobileNumberMatches, parseMobileNumber } from "@/features/listings/mobile-numbers";
import { searchProducts, type SearchFilters } from "./api";
import { AUDIO_VIDEO_CATEGORY, audioProductType, audioProductTypeOptions } from "./audio-product-types";
import { FOREIGN_PROPERTY_CATEGORY, isDomesticPropertyCategory } from "./property-filter-fields";
import { BAKU, canonicalPropertyRegion, propertyRegion } from "./property-geography";
import { propertyMatches, selectedPropertyFilters, withoutPropertyFilters } from "./property-filter-values";
import { getTransportOptionCatalog } from "./transport-filter-catalog";
import { getTransportFilterFields } from "./transport-filter-fields";
import { selectedTransportFilters, transportFilterOptions, transportMatches, withoutTransportFilters, type TransportFilterOptions } from "./transport-filter-values";
import { electronicsInventory, getElectronicsFilterFields, withoutElectronicsFilters, type ElectronicsFilterOptions } from "./electronics-filters";
import { getServiceFilterFields, serviceInventory, withoutServiceFilters, type ServiceFilterOptions } from "./service-filters";

const pageSize = 60;
const inventoryPageLimit = 5;

type ListingResults = {
  items: Listing[];
  count: number;
  audioTypes?: ReturnType<typeof audioProductTypeOptions>;
  transportOptions?: TransportFilterOptions;
  electronicsOptions?: ElectronicsFilterOptions;
  serviceOptions?: ServiceFilterOptions;
};

// The drawer and result matcher must use exactly the same public form schema.
export const getCatalogFilters = cache(async (id?: string) => {
  if (id === LOST_ITEMS) return catalogFilters(id, []);
  if (!id || !usesCatalogForm(id)) return [];
  const form = await getListingFieldOptions(id, { revalidate: 900 });
  const fields = catalogFilters(id, form);
  if (!fields.length) throw new Error("Kateqoriya filtrləri yüklənmədi.");
  return fields;
});

export async function getElectronicsCatalog(categoryId?: string, signal?: AbortSignal) {
  if (!categoryId || !getElectronicsFilterFields(categoryId).some(field => field.native)) return [];
  return getListingFieldOptions(categoryId, { revalidate: 900, signal }).catch(() => []);
}

export async function getServiceCatalog(categoryId?: string, signal?: AbortSignal) {
  if (!categoryId || !getServiceFilterFields(categoryId).some(field => field.native)) return [];
  return getListingFieldOptions(categoryId, { revalidate: 900, signal }).catch(() => []);
}

export function listingSearchContext(params: { title?: string | string[]; category?: string | string[]; location?: string | string[]; metro?: string | string[] }) {
  const title = Array.isArray(params.title) ? params.title[0] : params.title;
  const category = Array.isArray(params.category) ? params.category[0] : params.category;
  const domesticLocations = category !== FOREIGN_PROPERTY_CATEGORY;
  return {
    term: title?.trim().slice(0, 255) ?? "",
    locations: domesticLocations ? [params.location ?? []].flat().map(location => location.trim()).filter(Boolean) : [],
    metros: domesticLocations ? [params.metro ?? []].flat().map(metro => metro.trim()).filter(Boolean) : [],
  };
}

export async function listingLocationMatcher(locations: string[], metros: string[], property = false) {
  const regions = property ? locations.map(canonicalPropertyRegion) : locations;
  const filterMetro = metros.length > 0 && (!property || !regions.length || regions.includes(BAKU));
  if (!regions.length && !filterMetro) return () => true;

  const stations = filterMetro ? await getPublicPlaces("subways/1") : [];
  const stationIds = new Set(stations.filter(station => metros.includes(station.title)).map(station => station.id));
  return (item: Listing) => {
    const region = property ? propertyRegion(item) : item.location;
    if (regions.length && !regions.includes(region)) return false;
    if (!filterMetro || (regions.length && region !== BAKU)) return true;
    return (!property || region === BAKU) && item.subwayId !== undefined && stationIds.has(item.subwayId);
  };
}

export function matchesPrice(item: Listing, filters: SearchFilters) {
  const minimum = Number(filters.priceFrom ?? 0);
  if (minimum === 0 && filters.priceTo === undefined) return true;
  if (item.priceAmount === undefined) return false;
  return item.priceAmount >= minimum
    && item.priceAmount <= Number(filters.priceTo ?? Infinity);
}

async function collectInventory(loadPage: (page: number) => Promise<{ items: Listing[]; total: number; lastPage?: number }>) {
  const first = await loadPage(1);
  const lastPage = first.lastPage ?? Math.ceil(first.total / pageSize);
  // Only use a local fallback when the entire category can be read in a bounded batch.
  if (lastPage > inventoryPageLimit || first.total > pageSize * inventoryPageLimit) return null;
  const pages = await Promise.all(Array.from({ length: Math.max(0, lastPage - 1) }, (_, index) =>
    loadPage(index + 2)
  ));
  const items = [...new Map([first, ...pages].flatMap(page => page.items).map(item => [item.id, item])).values()];
  if (items.length !== first.total) return null;
  return items;
}

/** Local rows are added only after the remote page totals have been validated. */
function withLocalSamples(items: Listing[], filters: SearchFilters, term = "") {
  const samples = getLocalSamples(filters.categoryId, term).filter(item => {
    if (!matchesPrice(item, filters)) return false;
    const value = (key: string) => item.formFieldValues?.[Number(key)];
    return Object.entries(filters.attrs ?? {}).every(([key, selected]) =>
      !selected.length || selected.includes(String(value(key))))
      && Object.entries(filters.ranges ?? {}).every(([key, range]) => {
        const amount = Number(value(key));
        return amount >= Number(range.min ?? -Infinity) && amount <= Number(range.max ?? Infinity);
      });
  });
  if (!samples.length) return items;
  const all = filters.sortBy === "newest" ? [...samples, ...items] : [...items, ...samples];
  const direction = filters.sortBy === "cheap" ? 1 : filters.sortBy === "expensive" ? -1 : 0;
  if (direction) all.sort((a, b) => direction * ((a.priceAmount ?? 0) - (b.priceAmount ?? 0)));
  else if (term && !filters.sortBy) all.sort((a, b) => searchScore(b, term) - searchScore(a, term));
  return all;
}

async function boundedInventory(filters: SearchFilters, signal?: AbortSignal, countOnly = false) {
  const rows = await collectInventory(page => listProducts(pageSize, filters, { page, signal, countOnly }));
  return rows && withLocalSamples(rows, filters);
}

async function filterListingInventory(
  term: string, filters: SearchFilters, baseFilters: SearchFilters, matchesFieldFilters: (item: Listing) => boolean,
  matchesScope: (item: Listing) => boolean, countOnly: boolean, signal?: AbortSignal,
) {
  const [inventory, indexed] = await Promise.all([
    boundedInventory(baseFilters, signal, countOnly),
    term ? searchProducts(term, pageSize, baseFilters, undefined, { signal, countOnly }).catch(() => null) : null,
  ]);

  // The public search index omits these fields. Check the complete category rather than returning a partial count.
  if (!inventory) throw new Error("Filtrlər üzrə tam nəticə hazırda yüklənmədi.");

  const keywordRanks = new Map(indexed?.items.map((item, index) => [item.id, index]));
  const matches = inventory.filter(item =>
    matchesScope(item) && matchesPrice(item, filters)
    && (!term || keywordRanks.has(item.id) || searchScore(item, term) > 0)
    && matchesFieldFilters(item)
  );

  if (keywordRanks.size && !filters.sortBy) {
    matches.sort((a, b) => (keywordRanks.get(a.id) ?? pageSize) - (keywordRanks.get(b.id) ?? pageSize));
  }
  return { items: countOnly ? [] : matches.slice(0, pageSize), count: matches.length, inventory };
}

export async function getListingResults(
  term: string, filters: SearchFilters, locations: string[],
  { countOnly = false, metros = [], signal }: { countOnly?: boolean; metros?: string[]; signal?: AbortSignal } = {},
): Promise<ListingResults> {
  const discovery = filters;
  filters = withoutDiscoveryFilters(discovery);
  const discoveryActive = hasDiscoveryFilters(discovery);
  const sellerType = filters.sellerType;
  const domesticProperty = isDomesticPropertyCategory(filters.categoryId);
  const matchesLocation = await listingLocationMatcher(locations, metros, domesticProperty);
  // The public backend treats a zero price bound as an empty filter.
  const hasZeroPriceCeiling = Number(filters.priceTo) === 0;
  const matchesScope = (item: Listing) => (!sellerType || item.sellerType === sellerType)
    && matchesDiscovery(item, discovery) && matchesLocation(item) && (!hasZeroPriceCeiling || matchesPrice(item, filters));
  const needsCompleteInventory = Boolean(discoveryActive || sellerType || metros.length || hasZeroPriceCeiling || locations.length);
  if (filters.categoryId === REGISTRATION_PLATES_CATEGORY) {
    const typedPlate = term && parsePastedPlate(term);
    const typedPlateText = typedPlate ? plateNumberText(typedPlate) : "";
    if (filters.registrationPlate || typedPlate) {
      const plateFilter = filters.registrationPlate;
      const { items, count } = await filterListingInventory(typedPlate ? "" : term, filters,
        { ...filters, registrationPlate: undefined, priceFrom: undefined, priceTo: undefined }, item => {
          const plate = plateFromListing(item);
          return Boolean(plate && (!plateFilter || plateMatches(plate, plateFilter)) && (!typedPlateText || plateNumberText(plate) === typedPlateText));
        }, matchesScope, countOnly, signal);
      return { items, count };
    }
  }
  if (hasCatalogSelection(filters)) {
    const fields = await getCatalogFilters(filters.categoryId);
    const base = withoutCatalogFilters({ ...filters, priceFrom: undefined, priceTo: undefined });
    const { items, count } = await filterListingInventory(term, filters, base,
      catalogMatcher(filters, fields), matchesScope, countOnly, signal);
    return { items, count };
  }

  const propertyFilters = selectedPropertyFilters(filters);
  if (propertyFilters.length) {
    const baseFilters = withoutPropertyFilters(filters, propertyFilters);
    const { items, count } = await filterListingInventory(term, filters, baseFilters,
      item => propertyMatches(item, propertyFilters), matchesScope, countOnly, signal);
    return { items, count };
  }

  if (getTransportFilterFields(filters.categoryId).length) {
    const catalog = await getTransportOptionCatalog(filters.categoryId, signal);
    const selected = selectedTransportFilters(filters, catalog);
    const baseFilters = withoutTransportFilters({ ...filters, priceFrom: undefined, priceTo: undefined });
    try {
      const { items, count, inventory } = await filterListingInventory(term, filters, baseFilters,
        item => transportMatches(item, selected, catalog), matchesScope, countOnly, signal);
      return { items, count, transportOptions: countOnly ? undefined : transportFilterOptions(filters.categoryId, inventory, catalog) };
    } catch (error) {
      if (discoveryActive || selected.length || signal?.aborted) throw error;
      // An unfiltered category can still use the regular backend listing when the complete fallback is unavailable.
      filters = withoutTransportFilters(filters);
    }
  }

  const electronicsFields = getElectronicsFilterFields(filters.categoryId);
  if (electronicsFields.length) {
    const numberFilter = filters.mobileNumber;
    const typedNumber = filters.categoryId === MOBILE_NUMBERS_CATEGORY ? parseMobileNumber(term) : undefined;
    const hasLocalSelection = Boolean(numberFilter || typedNumber || filters.audioType || electronicsFields.some(field => filters.attrs?.[field.id]?.length));
    const catalog = countOnly && !hasLocalSelection ? [] : await getElectronicsCatalog(filters.categoryId, signal);
    const electronics = electronicsInventory(filters, catalog);
    const base = withoutElectronicsFilters({ ...filters, audioType: undefined, priceFrom: undefined, priceTo: undefined });
    const audio = filters.categoryId === AUDIO_VIDEO_CATEGORY;
    try {
      const { items, count, inventory } = await filterListingInventory(typedNumber ? "" : term, filters, base, item => {
        if ((numberFilter || typedNumber) && (!item.mobileNumber
          || (numberFilter && !mobileNumberMatches(item.mobileNumber, numberFilter))
          || (typedNumber && !mobileNumberMatches(item.mobileNumber, typedNumber)))) return false;
        return electronics.matches(item) && (!filters.audioType || audioProductType(item.title, item.audioTypeFieldValue) === filters.audioType);
      }, matchesScope, countOnly, signal);
      return {
        items, count,
        electronicsOptions: countOnly ? undefined : electronics.options(inventory),
        audioTypes: audio && !countOnly ? audioProductTypeOptions(inventory) : undefined,
      };
    } catch (error) {
      if (discoveryActive || hasLocalSelection || signal?.aborted) throw error;
    }
  }

  const serviceFields = getServiceFilterFields(filters.categoryId);
  const hasServiceSelection = serviceFields.some(field => filters.attrs?.[field.id]?.length);
  if (serviceFields.length && (!countOnly || hasServiceSelection)) {
    const catalog = await getServiceCatalog(filters.categoryId, signal);
    const service = serviceInventory(filters, catalog);
    const base = withoutServiceFilters({ ...filters, priceFrom: undefined, priceTo: undefined });
    try {
      const { items, count, inventory } = await filterListingInventory(term, filters, base, service.matches, matchesScope, countOnly, signal);
      return { items, count, serviceOptions: countOnly ? undefined : service.options(inventory) };
    } catch (error) {
      if (discoveryActive || hasServiceSelection || signal?.aborted) throw error;
    }
  }

  if (discoveryActive) {
    const { items, count } = await filterListingInventory(term, filters, filters, () => true, matchesScope, countOnly, signal);
    return { items, count };
  }

  const limit = countOnly && !locations.length ? 1 : pageSize;
  let result: { items: Listing[]; total: number };
  if (needsCompleteInventory) {
    const inventory = term
      ? await collectInventory(page => searchProducts(term, pageSize, filters, undefined, { page, signal, countOnly }))
      : await boundedInventory(filters, signal, countOnly);
    if (!inventory) throw new Error("Filtrlər üzrə tam nəticə hazırda yüklənmədi.");
    const rows = term ? withLocalSamples(inventory, filters, term) : inventory;
    result = { items: rows, total: rows.length };
  } else {
    const remote = term
      ? await searchProducts(term, limit, filters, undefined, { signal, countOnly })
      : await listProducts(limit, filters, { signal, countOnly });
    const rows = withLocalSamples(remote.items, filters, term);
    result = { items: rows, total: remote.total + rows.length - remote.items.length };
  }
  const items = result.items.filter(matchesScope);
  if (term && !items.length && !result.total && filters.categoryId) {
    const [root] = await getListingCategoryPath(filters.categoryId);
    if (root?.id === REAL_ESTATE_CATEGORY) {
      const inventory = await boundedInventory(filters, signal, countOnly).catch(() => null);
      const matched = inventory?.filter(item => matchesScope(item) && searchScore(item, term) > 0);
      if (matched) return { items: countOnly ? [] : matched.slice(0, pageSize), count: matched.length };
    }
  }
  return { items: countOnly ? [] : items.slice(0, pageSize), count: needsCompleteInventory || locations.length ? items.length : result.total };
}
