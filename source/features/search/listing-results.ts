import { listProducts } from "@/features/listings/listing-api";
import type { Listing } from "@/features/listings/data";
import { searchProducts, type SearchFilters } from "./api";
import { AUDIO_VIDEO_CATEGORY, audioProductType, audioProductTypeOptions } from "./audio-product-types";

const pageSize = 60;
const audioPageLimit = 5;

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
  return text.toLocaleLowerCase("az").normalize("NFKD").replace(/\p{M}/gu, "").replace(/ı/g, "i").match(/[\p{L}\p{N}]+/gu) ?? [];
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

async function audioInventory(filters: SearchFilters, signal?: AbortSignal) {
  const withoutPrice = { ...filters, priceFrom: undefined, priceTo: undefined };
  const first = await listProducts(pageSize, withoutPrice, { signal });
  // Offer title-based types only when the complete inventory can be read in a bounded batch.
  if (first.lastPage > audioPageLimit || first.total > pageSize * audioPageLimit) return null;
  const pages = await Promise.all(Array.from({ length: Math.max(0, first.lastPage - 1) }, (_, index) =>
    listProducts(pageSize, withoutPrice, { page: index + 2, signal })
  ));
  const items = [...new Map([first, ...pages].flatMap(page => page.items).map(item => [item.id, item])).values()];
  if (items.length !== first.total) return null;
  return items;
}

export async function getListingResults(
  term: string, filters: SearchFilters, locations: string[],
  { countOnly = false, signal }: { countOnly?: boolean; signal?: AbortSignal } = {},
): Promise<ListingResults> {
  const inLocation = (item: Listing) => !locations.length || locations.includes(item.location);

  if (filters.categoryId === AUDIO_VIDEO_CATEGORY) {
    const [inventory, indexed] = await Promise.all([
      audioInventory(filters, signal).catch(() => null),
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
  return { items: countOnly ? [] : items, count: locations.length ? items.length : result.total };
}
