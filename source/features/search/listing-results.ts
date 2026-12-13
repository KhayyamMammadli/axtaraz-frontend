import { listProducts } from "@/features/listings/listing-api";
import type { Listing } from "@/features/listings/data";
import { getListingCategoryPath } from "@/features/listings/catalog-api";
import { REAL_ESTATE_CATEGORY } from "@/features/listings/catalog-tree";
import { searchProducts, type SearchFilters } from "./api";
import { AUDIO_VIDEO_CATEGORY, audioProductType, audioProductTypeOptions } from "./audio-product-types";
import { APARTMENTS_CATEGORY, APARTMENT_TRANSACTION_FIELD, apartmentTransaction, isApartmentOffer, isApartmentTransaction, type ApartmentTransaction } from "./apartment-transaction";

const pageSize = 60;
const inventoryPageLimit = 5;

type ListingResults = {
  items: Listing[];
  count: number;
  audioTypes?: ReturnType<typeof audioProductTypeOptions>;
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

async function boundedInventory(filters: SearchFilters, signal?: AbortSignal) {
  const first = await listProducts(pageSize, filters, { signal });
  // Only use a local fallback when the entire category can be read in a bounded batch.
  if (first.lastPage > inventoryPageLimit || first.total > pageSize * inventoryPageLimit) return null;
  const pages = await Promise.all(Array.from({ length: Math.max(0, first.lastPage - 1) }, (_, index) =>
    listProducts(pageSize, filters, { page: index + 2, signal })
  ));
  const items = [...new Map([first, ...pages].flatMap(page => page.items).map(item => [item.id, item])).values()];
  if (items.length !== first.total) return null;
  return items;
}

export function selectedApartmentTransactions(filters: SearchFilters): ApartmentTransaction[] {
  return filters.categoryId === APARTMENTS_CATEGORY
    ? filters.attrs?.[APARTMENT_TRANSACTION_FIELD]?.filter(isApartmentTransaction) ?? [] : [];
}

export function withoutApartmentTransaction(filters: SearchFilters): SearchFilters {
  const attrs = { ...filters.attrs };
  delete attrs[APARTMENT_TRANSACTION_FIELD];
  return { ...filters, attrs };
}

async function filterApartments(
  term: string, filters: SearchFilters, selected: ApartmentTransaction[], inLocation: (item: Listing) => boolean,
  countOnly: boolean, signal?: AbortSignal,
): Promise<ListingResults> {
  const baseFilters = withoutApartmentTransaction(filters);
  const [inventory, native, indexed] = await Promise.all([
    boundedInventory(baseFilters, signal).catch(() => null),
    boundedInventory(filters, signal).catch(() => null),
    term ? searchProducts(term, pageSize, baseFilters, undefined, { signal, countOnly }).catch(() => null) : Promise.resolve(null),
  ]);

  if (!inventory && !native) throw new Error("Elan növü üzrə nəticələr hazırda yüklənmədi.");
  const nativeIds = new Set(native?.map(item => item.id));
  const keywordRanks = new Map(indexed?.items.map((item, index) => [item.id, index]));
  const query = titleTokens(term);
  const matches = (inventory ?? native ?? []).filter(item => {
    if (!inLocation(item) || !isApartmentOffer(item)) return false;
    if (term && !keywordRanks.has(item.id) && (!query.length || !matchesTerm(item.title, query))) return false;
    const transaction = apartmentTransaction(item);
    if (!item.apartmentTransactionValue?.toString().trim() && nativeIds.has(item.id)) return true;
    return transaction !== undefined && selected.includes(transaction);
  });

  if (keywordRanks.size && !filters.sortBy) {
    matches.sort((a, b) => (keywordRanks.get(a.id) ?? pageSize) - (keywordRanks.get(b.id) ?? pageSize));
  }
  return { items: countOnly ? [] : matches.slice(0, pageSize), count: matches.length };
}

export async function getListingResults(
  term: string, filters: SearchFilters, locations: string[],
  { countOnly = false, signal }: { countOnly?: boolean; signal?: AbortSignal } = {},
): Promise<ListingResults> {
  const inLocation = (item: Listing) => !locations.length || locations.includes(item.location);
  const transactions = selectedApartmentTransactions(filters);
  if (transactions.length) return filterApartments(term, filters, transactions, inLocation, countOnly, signal);

  if (filters.categoryId === AUDIO_VIDEO_CATEGORY) {
    const [inventory, indexed] = await Promise.all([
      boundedInventory({ ...filters, priceFrom: undefined, priceTo: undefined }, signal).catch(() => null),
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
    : await listProducts(limit, filters, { signal });
  const items = result.items.filter(inLocation);
  if (term && !items.length && !result.total && filters.categoryId) {
    const [root] = await getListingCategoryPath(filters.categoryId);
    if (root?.id === REAL_ESTATE_CATEGORY) {
      const query = titleTokens(term);
      if (query.length) {
        const inventory = await boundedInventory(filters, signal).catch(() => null);
        const matched = inventory?.filter(item => inLocation(item) && matchesTerm(item.title, query));
        if (matched) return { items: countOnly ? [] : matched.slice(0, pageSize), count: matched.length };
      }
    }
  }
  return { items: countOnly ? [] : items, count: locations.length ? items.length : result.total };
}
