import { completeInventory } from "./complete-inventory";
import { cache } from "react";
import { comparePrices, isJobCategory, priceMatchesRange } from "./price-range";
import { mergePublishedListings } from "@/features/listings/merge-published";
import { frontendInventory } from "./frontend-inventory";
import { combinedPrices, listingConstraints, withoutPrice } from "./listing-constraints";
import { listingQuery, orderListingMatches, rankListings } from "./search-relevance";
import { withFieldLines } from "@/features/listings/form-attributes";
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
import { filterParams, searchProducts, type SearchFilters } from "./api";
import { AUDIO_VIDEO_CATEGORY, matchesAudioType, audioProductTypeOptions } from "./audio-product-types";
import { FOREIGN_PROPERTY_CATEGORY, isDomesticPropertyCategory } from "./property-filter-fields";
import { BAKU, canonicalPropertyRegion, propertyRegion } from "./property-geography";
import { propertyMatches, selectedPropertyFilters, withoutPropertyFilters } from "./property-filter-values";
import { getTransportOptionCatalog } from "./transport-filter-catalog";
import { getTransportFilterFields } from "./transport-filter-fields";
import { selectedTransportFilters, transportFilterOptions, transportMatches, withoutTransportFilters, type TransportFilterOptions } from "./transport-filter-values";
import { electronicsInventory, getElectronicsFilterFields, withoutElectronicsFilters, type ElectronicsFilterOptions } from "./electronics-filters";
import { getServiceFilterFields, serviceInventory, withoutServiceFilters, type ServiceFilterOptions } from "./service-filters";

const pageSize = 60;

type ListingResults = {
  moreHighlights?: Promise<Listing[]>;
  nextPage?: number;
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
  return priceMatchesRange(item.priceAmount, filters);
}

type ListingPage = { items: Listing[]; total: number; lastPage?: number };
type ReadPage = (page: number) => Promise<ListingPage>;

export function searchContinuation(current: URLSearchParams) {
  const params = new URLSearchParams(current);
  const pages = params.getAll("page");
  params.delete("page");
  params.sort();
  const page = pages.length === 1 && /^[1-9]\d*$/.test(pages[0]) ? Number(pages[0]) : 1;
  return { page: Number.isSafeInteger(page) ? page : 1, scope: params.toString() };
}

// A direct link must restore its prefix as well as the latest page. Stop at the
// actual last page, or if the service repeats a page without adding any IDs.
async function remotePrefix(read: ReadPage, requested: number) {
  const first = await read(1);
  const seen = new Set<string>();
  const items: Listing[] = [];
  let page = 1;
  let last = first.lastPage && first.lastPage > 1 ? first.lastPage : Math.ceil(first.total / pageSize);
  let batch = first;
  while (true) {
    const previous = items.length;
    for (const item of batch.items) {
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      items.push(item);
    }
    if (items.length === previous || items.length >= first.total) last = page;
    if (page >= last || page >= requested) break;
    batch = await read(++page);
  }
  const nextPage = page < last ? page + 1 : undefined;
  return { items, total: nextPage ? first.total : items.length, nextPage };
}

// Per-render reuse avoids repeating page one when a category is too large
// for local facets and falls back to normal remote pagination.
function listingPages(signal?: AbortSignal, countOnly = false) {
  const loaded = new Map<string, Promise<ListingPage>>();
  return (filters: SearchFilters, size = pageSize): ReadPage => {
    const key = filterParams("", filters, true).toString();
    return page => {
      signal?.throwIfAborted();
      const id = size + "/" + page + "/" + key;
      let result = loaded.get(id);
      if (!result) {
        result = listProducts(size, filters, { page, signal, countOnly });
        loaded.set(id, result);
      }
      return result;
    };
  };
}

/** Local rows are added only after the remote page totals have been validated. */
async function withFrontendInventory(items: Listing[], filters: SearchFilters, term = "") {
  const localRows = (await frontendInventory(filters.categoryId, term)).filter(item => {
    if (!matchesPrice(item, filters)) return false;
    const value = (key: string) => item.formFieldValues?.[Number(key)];
    return Object.entries(filters.attrs ?? {}).every(([key, selected]) =>
      !selected.length || selected.includes(String(value(key))))
      && Object.entries(filters.ranges ?? {}).every(([key, range]) => {
        const amount = Number(value(key));
        return amount >= Number(range.min ?? -Infinity) && amount <= Number(range.max ?? Infinity);
      });
  });
  const sort = filters.sortBy;
  if (!localRows.length && sort !== "cheap" && sort !== "expensive") return items;
  const merged = mergePublishedListings(items, localRows.filter(item => item.publishedAt));
  const samples = localRows.filter(item => !item.publishedAt);
  const all = sort === "newest" ? [...samples, ...merged] : [...merged, ...samples];
  if (sort === "cheap" || sort === "expensive") all.sort((a, b) => comparePrices(a.priceAmount, b.priceAmount, sort));
  else if (term && !filters.sortBy) return orderListingMatches(all, term);
  return all;
}

async function loadInventory(filters: SearchFilters, pages: ReturnType<typeof listingPages>) {
  const rows = await completeInventory(pages(filters), pageSize);
  return rows && withFrontendInventory(rows, filters);
}

async function filterListingInventory(
  term: string, filters: SearchFilters, baseFilters: SearchFilters, matchesFieldFilters: (item: Listing) => boolean,
  matchesScope: (item: Listing) => boolean, countOnly: boolean, pages: ReturnType<typeof listingPages>,
) {
  // A validated complete category already contains the searchable fields.
  // A second index lookup would delay results and can revive stale titles.
  const inventory = await loadInventory(baseFilters, pages);
  if (!inventory) throw new Error("Filtrlər üzrə tam nəticə hazırda yüklənmədi.");
  const readable = inventory.map(item => ({ item, view: withFieldLines(item) }));
  const eligible = readable.filter(({ view }) => matchesScope(view) && matchesPrice(view, filters) && matchesFieldFilters(view))
    .map(({ item }) => item);
  const matches = term ? rankListings(eligible, term, countOnly || Boolean(filters.sortBy)) : eligible;
  return { items: countOnly ? [] : matches, count: matches.length, inventory: readable.map(({ view }) => view) };
}

/**
 * A typed search the BROWSER can load from api.axtar.az by itself (features/search/browser-results.tsx): words with
 * the filters api.axtar.az understands (category, price, sort, attrs / ranges, one ad type). The site's own derived
 * filters (place / metro, seller type, discovery topics, property / transport / electronics / service forms, plates,
 * numbers) are not known to api.axtar.az yet: those pages still go through getListingResults on the server.
 */
export function browserSearchable(term: string, filters: SearchFilters, locations: string[], metros: string[]) {
  const query = listingQuery(term);
  if (!query.text || locations.length || metros.length) return false;
  const adTypes = filters.adTypes ?? (query.type ? [query.type] : []);
  const category = filters.categoryId;
  return adTypes.length <= 1 && !filters.sellerType && !filters.audioType && !filters.registrationPlate && !filters.mobileNumber
    && !hasDiscoveryFilters(filters) && !hasCatalogSelection(filters) && !selectedPropertyFilters(filters).length
    && !getTransportFilterFields(category).length && !getElectronicsFilterFields(category).length && !getServiceFilterFields(category).length
    && Number(filters.priceTo) !== 0 && !(isJobCategory(category) && (filters.priceFrom || filters.priceTo));
}

export async function getListingResults(
  term: string, filters: SearchFilters, locations: string[],
  { countOnly = false, metros = [], signal, page = 1, highlights = false }: { highlights?: boolean; countOnly?: boolean; metros?: string[]; signal?: AbortSignal; page?: number } = {},
): Promise<ListingResults> {
  const pages = listingPages(signal, countOnly);
  const query = listingConstraints(term);
  if (query.locations.length) {
    locations = locations.length ? locations.filter(place => query.locations.includes(place)) : query.locations;
    if (!locations.length) return { items: [], count: 0 };
  }
  if (query.from !== undefined || query.to !== undefined) {
    const prices = combinedPrices(filters, query);
    if (Number(prices.priceFrom) > Number(prices.priceTo)) return { items: [], count: 0 };
    filters = { ...filters, ...prices };
  }
  term = withoutPrice(query.text);
  const hasCategoryIntent = filters.attrs?.property_intent?.length || filters.attrs?.transport_intent?.length;
  const adTypes = filters.adTypes ?? (query.type && !hasCategoryIntent ? [query.type] : undefined);
  const discovery = filters;
  filters = withoutDiscoveryFilters(discovery);
  const discoveryActive = hasDiscoveryFilters(discovery);
  const sellerType = filters.sellerType;
  const domesticProperty = isDomesticPropertyCategory(filters.categoryId);
  const matchesLocation = await listingLocationMatcher(locations, metros, domesticProperty);
  // The public backend treats a zero price bound as an empty filter.
  const hasZeroPriceCeiling = Number(filters.priceTo) === 0;
  const salaryBounds = isJobCategory(filters.categoryId) && Boolean(filters.priceFrom || filters.priceTo);
  const matchesBase = (item: Listing) => (!adTypes?.length || Boolean(item.adType && adTypes.includes(item.adType)))
    && (!sellerType || item.sellerType === sellerType)
    && matchesLocation(item) && (!(hasZeroPriceCeiling || salaryBounds) || matchesPrice(item, filters));
  const needsCompleteInventory = Boolean(adTypes?.length || discoveryActive || sellerType || metros.length || hasZeroPriceCeiling || locations.length);
  const matchesScope = (item: Listing) => matchesBase(item) && matchesDiscovery(item, discovery);
  if (hasCatalogSelection(filters)) {
    const fields = await getCatalogFilters(filters.categoryId);
    const base = withoutCatalogFilters({ ...filters, priceFrom: undefined, priceTo: undefined });
    const { items, count } = await filterListingInventory(term, filters, base,
      catalogMatcher(filters, fields), matchesScope, countOnly, pages);
    return { items, count };
  }

  const propertyFilters = selectedPropertyFilters(filters);
  if (propertyFilters.length) {
    const baseFilters = withoutPropertyFilters(filters, propertyFilters);
    const { items, count } = await filterListingInventory(term, filters, baseFilters,
      item => propertyMatches(item, propertyFilters), matchesScope, countOnly, pages);
    return { items, count };
  }

  if (getTransportFilterFields(filters.categoryId).length) {
    const catalog = await getTransportOptionCatalog(filters.categoryId, signal);
    const selected = selectedTransportFilters(filters, catalog);
    const plateFilter = filters.registrationPlate;
    const typedPlate = filters.categoryId === REGISTRATION_PLATES_CATEGORY && term ? parsePastedPlate(term) : undefined;
    const exactPlate = typedPlate && plateNumberText(typedPlate);
    const baseFilters = withoutTransportFilters({ ...filters, registrationPlate: undefined, priceFrom: undefined, priceTo: undefined });
    try {
      const { items, count, inventory } = await filterListingInventory(typedPlate ? "" : term, filters, baseFilters, item => {
        if (!transportMatches(item, selected, catalog)) return false;
        if (!plateFilter && !exactPlate) return true;
        const plate = item.registrationPlate ?? plateFromListing(item);
        return Boolean(plate && (!plateFilter || plateMatches(plate, plateFilter)) && (!exactPlate || plateNumberText(plate) === exactPlate));
      }, matchesScope, countOnly, pages);
      return { items, count, transportOptions: countOnly ? undefined : transportFilterOptions(filters.categoryId, inventory, catalog) };
    } catch (error) {
      if (discoveryActive || selected.length || plateFilter || exactPlate || signal?.aborted) throw error;
      // An unfiltered category can still use the regular backend listing when the complete fallback is unavailable.
      filters = withoutTransportFilters(filters);
    }
  }

  const electronicsFields = getElectronicsFilterFields(filters.categoryId);
  if (electronicsFields.length) {
    const numberFilter = filters.mobileNumber;
    const typedNumber = filters.categoryId === MOBILE_NUMBERS_CATEGORY ? parseMobileNumber(term) : undefined;
    const hasLocalSelection = Boolean(numberFilter || typedNumber || filters.audioType || electronicsFields.some(field => filters.attrs?.[field.id]?.length));
    const catalog = countOnly && !hasLocalSelection && !discoveryActive ? [] : await getElectronicsCatalog(filters.categoryId, signal);
    const electronics = electronicsInventory(filters, catalog);
    const base = withoutElectronicsFilters({ ...filters, audioType: undefined, priceFrom: undefined, priceTo: undefined });
    const audio = filters.categoryId === AUDIO_VIDEO_CATEGORY;
    try {
      const { items, count, inventory } = await filterListingInventory(typedNumber ? "" : term, filters, base, item => {
        if ((numberFilter || typedNumber) && (!item.mobileNumber
          || (numberFilter && !mobileNumberMatches(item.mobileNumber, numberFilter))
          || (typedNumber && !mobileNumberMatches(item.mobileNumber, typedNumber)))) return false;
        return electronics.matches(item) && matchesAudioType(item, filters.audioType);
      }, item => matchesBase(item) && (!discoveryActive || matchesDiscovery(item, discovery, electronics.discovery(item))), countOnly, pages);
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
      const { items, count, inventory } = await filterListingInventory(term, filters, base, service.matches, matchesScope, countOnly, pages);
      return { items, count, serviceOptions: countOnly ? undefined : service.options(inventory) };
    } catch (error) {
      if (discoveryActive || hasServiceSelection || signal?.aborted) throw error;
    }
  }

  if (discoveryActive) {
    const { items, count } = await filterListingInventory(term, filters, filters, () => true, matchesScope, countOnly, pages);
    return { items, count };
  }

  const limit = countOnly && !locations.length && !salaryBounds ? 1 : pageSize;
  let moreHighlights: Promise<Listing[]> | undefined;
  let result: { items: Listing[]; total: number; nextPage?: number };
  if (needsCompleteInventory) {
    const inventory = term
      ? await completeInventory(page => searchProducts(term, pageSize, filters, undefined, { page, signal, countOnly }), pageSize, signal)
      : await loadInventory(filters, pages);
    if (!inventory) throw new Error("Filtrlər üzrə tam nəticə hazırda yüklənmədi.");
    const rows = term ? await withFrontendInventory(inventory, filters, term) : inventory;
    result = { items: rows, total: rows.length };
  } else {
    const fetchPage: ReadPage = term
      ? index => searchProducts(term, limit, filters, undefined, { page: index, signal, countOnly })
      : pages(filters, limit);
    const loaded = new Map<number, Promise<ListingPage>>();
    const read: ReadPage = index => {
      const batch = loaded.get(index) ?? fetchPage(index);
      loaded.set(index, batch);
      return batch;
    };
    const remote: ListingPage & { nextPage?: number } = countOnly ? await read(1)
      : await remotePrefix(read, Number.isSafeInteger(page) && page > 0 ? page : 1);
    const rows = await withFrontendInventory(remote.items, filters, term);
    // Do not show a trailing block of local rows before requested server pages
    // can be merged. Otherwise the next page gets inserted above cards already seen.
    result = {
      items: remote.nextPage ? rows.slice(0, remote.items.length) : rows,
      total: remote.total + rows.length - remote.items.length,
      nextPage: remote.nextPage,
    };
    // Keep normal paging fast. Stream only eligible additional cards, using
    // the same scoped reader (including sort, query, price and attributes).
    if (highlights && remote.nextPage) {
      const seen = new Set(result.items.map(item => item.id));
      moreHighlights = completeInventory(read, pageSize, signal).then(all => {
        if (!all) return [];
        return all.filter(item => !seen.has(item.id) && matchesScope(item) &&
          (item.oldPrice || item.services?.length || ["vip", "premium", "urgent"].includes(item.level ?? "")));
      }).catch(() => []);
    }
  }
  const items = result.items.filter(matchesScope);
  // Only correct the salary total when all matches are available. Never substitute
  // a single page length for the total reported by a larger remote index.
  const completeSalary = salaryBounds && result.items.length === result.total;
  if (term && !items.length && !result.total && filters.categoryId) {
    const [root] = await getListingCategoryPath(filters.categoryId);
    if (root?.id === REAL_ESTATE_CATEGORY) {
      const inventory = await loadInventory(filters, pages).catch(() => null);
      const matched = inventory && rankListings(inventory.filter(matchesScope), term, Boolean(filters.sortBy));
      if (matched) return { items: countOnly ? [] : matched, count: matched.length };
    }
  }
  return {
    items: countOnly ? [] : items,
    count: needsCompleteInventory || completeSalary ? items.length : result.total,
    ...(result.nextPage ? { nextPage: result.nextPage } : {}),
    ...(moreHighlights ? { moreHighlights } : {}),
  };
}
