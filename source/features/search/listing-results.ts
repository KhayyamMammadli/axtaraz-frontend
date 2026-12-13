import { listProducts } from "@/features/listings/listing-api";
import type { Listing } from "@/features/listings/data";
import { getListingCategoryPath } from "@/features/listings/catalog-api";
import { REAL_ESTATE_CATEGORY } from "@/features/listings/catalog-tree";
import { searchProducts, type SearchFilters } from "./api";
import { AUDIO_VIDEO_CATEGORY, audioProductType, audioProductTypeOptions } from "./audio-product-types";
import { propertyMatches, selectedPropertyFilters, withoutPropertyFilters } from "./property-filter-values";
import { getTransportOptionCatalog } from "./transport-filter-catalog";
import { getTransportFilterFields } from "./transport-filter-fields";
import { selectedTransportFilters, transportFilterOptions, transportMatches, withoutTransportFilters } from "./transport-filter-values";

const pageSize = 60;
const inventoryPageLimit = 5;

type ListingResults = {
  items: Listing[];
  count: number;
  audioTypes?: ReturnType<typeof audioProductTypeOptions>;
  transportOptions?: ReturnType<typeof transportFilterOptions>;
};

export function listingSearchContext(params: { title?: string | string[]; location?: string | string[] }) {
  const title = Array.isArray(params.title) ? params.title[0] : params.title;
  return {
    term: title?.trim().slice(0, 255) ?? "",
    locations: [params.location ?? []].flat().map(location => location.trim()).filter(Boolean),
  };
}

function titleTokens(text: string) {
  return text.toLocaleLowerCase("az").normalize("NFKD").replace(/\p{M}/gu, "").replace(/ı/g, "i").replace(/ə/g, "e").match(/[\p{L}\p{N}]+/gu) ?? [];
}

function matchesTerm(title: string, query: string[]) {
  const words = titleTokens(title);
  return query.every(token => words.some(word => word === token || (token.length >= 3 && word.startsWith(token))));
}

function matchesPrice(item: Listing, filters: SearchFilters) {
  if (filters.priceFrom === undefined && filters.priceTo === undefined) return true;
  if (item.priceAmount === undefined) return false;
  return item.priceAmount >= Number(filters.priceFrom ?? 0)
    && item.priceAmount <= Number(filters.priceTo ?? Infinity);
}

async function boundedInventory(filters: SearchFilters, signal?: AbortSignal, countOnly = false) {
  const first = await listProducts(pageSize, filters, { signal, countOnly });
  // Only use a local fallback when the entire category can be read in a bounded batch.
  if (first.lastPage > inventoryPageLimit || first.total > pageSize * inventoryPageLimit) return null;
  const pages = await Promise.all(Array.from({ length: Math.max(0, first.lastPage - 1) }, (_, index) =>
    listProducts(pageSize, filters, { page: index + 2, signal, countOnly })
  ));
  const items = [...new Map([first, ...pages].flatMap(page => page.items).map(item => [item.id, item])).values()];
  if (items.length !== first.total) return null;
  return items;
}

async function filterListingInventory(
  term: string, filters: SearchFilters, baseFilters: SearchFilters, matchesFieldFilters: (item: Listing) => boolean,
  inLocation: (item: Listing) => boolean, countOnly: boolean, signal?: AbortSignal,
) {
  const [inventory, indexed] = await Promise.all([
    boundedInventory(baseFilters, signal, countOnly),
    term ? searchProducts(term, pageSize, baseFilters, undefined, { signal, countOnly }).catch(() => null) : null,
  ]);

  // The public search index omits these fields. Check the complete category rather than returning a partial count.
  if (!inventory) throw new Error("Filtrlər üzrə tam nəticə hazırda yüklənmədi.");

  const keywordRanks = new Map(indexed?.items.map((item, index) => [item.id, index]));
  const query = titleTokens(term);
  const matches = inventory.filter(item =>
    inLocation(item) && matchesPrice(item, filters)
    && (!term || keywordRanks.has(item.id) || (query.length > 0 && matchesTerm(item.title, query)))
    && matchesFieldFilters(item)
  );

  if (keywordRanks.size && !filters.sortBy) {
    matches.sort((a, b) => (keywordRanks.get(a.id) ?? pageSize) - (keywordRanks.get(b.id) ?? pageSize));
  }
  return { items: countOnly ? [] : matches.slice(0, pageSize), count: matches.length, inventory };
}

export async function getListingResults(
  term: string, filters: SearchFilters, locations: string[],
  { countOnly = false, signal }: { countOnly?: boolean; signal?: AbortSignal } = {},
): Promise<ListingResults> {
  const inLocation = (item: Listing) => !locations.length || locations.includes(item.location);
  const propertyFilters = selectedPropertyFilters(filters);
  if (propertyFilters.length) {
    const baseFilters = withoutPropertyFilters(filters, propertyFilters);
    const { items, count } = await filterListingInventory(term, filters, baseFilters,
      item => propertyMatches(item, propertyFilters), inLocation, countOnly, signal);
    return { items, count };
  }

  if (getTransportFilterFields(filters.categoryId).length) {
    const catalog = await getTransportOptionCatalog(filters.categoryId, signal);
    const selected = selectedTransportFilters(filters, catalog);
    const baseFilters = withoutTransportFilters({ ...filters, priceFrom: undefined, priceTo: undefined });
    try {
      const { items, count, inventory } = await filterListingInventory(term, filters, baseFilters,
        item => transportMatches(item, selected, catalog), inLocation, countOnly, signal);
      return { items, count, transportOptions: countOnly ? undefined : transportFilterOptions(filters.categoryId, inventory, catalog) };
    } catch (error) {
      if (selected.length || signal?.aborted) throw error;
      // An unfiltered category can still use the regular backend listing when the complete fallback is unavailable.
      filters = withoutTransportFilters(filters);
    }
  }

  if (filters.categoryId === AUDIO_VIDEO_CATEGORY) {
    const [inventory, indexed] = await Promise.all([
      boundedInventory({ ...filters, priceFrom: undefined, priceTo: undefined }, signal, countOnly).catch(() => null),
      term ? searchProducts(term, pageSize, filters, undefined, { signal, countOnly }).catch(() => null) : Promise.resolve(null),
    ]);

    if (inventory) {
      const indexedIds = new Set(indexed?.items.map(item => item.id));
      const query = titleTokens(term);
      let matching = inventory.filter(item =>
        (!term || indexedIds.has(item.id) || (query.length > 0 && matchesTerm(item.title, query)))
        && inLocation(item) && matchesPrice(item, filters)
        && (!filters.audioType || audioProductType(item.title, item.audioTypeFieldValue) === filters.audioType)
      );

      if (term && !filters.sortBy && indexed?.items.length) {
        const rank = new Map(indexed.items.map((item, index) => [item.id, index]));
        matching = matching.sort((a, b) => (rank.get(a.id) ?? pageSize) - (rank.get(b.id) ?? pageSize));
      }

      return {
        items: countOnly ? [] : matching.slice(0, pageSize),
        count: matching.length,
        audioTypes: countOnly ? undefined : audioProductTypeOptions(inventory),
      };
    }

    if (filters.audioType) throw new Error("Məhsul növü üzrə nəticələr hazırda yüklənmədi.");
    if (indexed) {
      const items = indexed.items.filter(inLocation);
      return { items: countOnly ? [] : items, count: locations.length ? items.length : indexed.total };
    }
  }

  const limit = countOnly && !locations.length ? 1 : pageSize;
  const result = term
    ? await searchProducts(term, limit, filters, undefined, { signal, countOnly })
    : await listProducts(limit, filters, { signal, countOnly });
  const items = result.items.filter(inLocation);
  if (term && !items.length && !result.total && filters.categoryId) {
    const [root] = await getListingCategoryPath(filters.categoryId);
    if (root?.id === REAL_ESTATE_CATEGORY) {
      const query = titleTokens(term);
      if (query.length) {
        const inventory = await boundedInventory(filters, signal, countOnly).catch(() => null);
        const matched = inventory?.filter(item => inLocation(item) && matchesTerm(item.title, query));
        if (matched) return { items: countOnly ? [] : matched.slice(0, pageSize), count: matched.length };
      }
    }
  }
  return { items: countOnly ? [] : items, count: locations.length ? items.length : result.total };
}
