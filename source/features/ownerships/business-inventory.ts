import { AD_TYPE_VALUES, parseAdType, type AdType } from "@/features/listings/ad-types";
import { searchScore } from "@/features/search/search-relevance";
import type { ListingProduct } from "@/features/listings/api";

export type BusinessFilters = {
  page: number;
  query: string;
  categoryIds?: number[];
  adType?: AdType;
};

function searchable(value: string) {
  return value.toLocaleLowerCase("az").normalize("NFD").replace(/\p{M}/gu, "").replace(/ı/g, "i").replace(/ə/g, "e");
}

// Keep the navigation stable as the customer changes filters. Only the result count is scoped.
export function filterBusinessInventory(products: ListingProduct[], { categoryIds, query, adType, page }: BusinessFilters) {
  const allowed = categoryIds && new Set(categoryIds);
  const terms = searchable(query).split(/\s+/).filter(Boolean);
  const availableCategoryIds = new Set<number>();
  const types = new Set<AdType>();
  const active = products.filter(item => !item.status || item.status === "active");
  const matches = active.filter(item => {
    const id = Number(item.category_id ?? item.category?.id);
    if (Number.isSafeInteger(id) && id > 0) availableCategoryIds.add(id);
    const type = parseAdType(item.ad_type);
    types.add(type);
    if ((allowed && !allowed.has(id)) || (adType && type !== adType)) return false;
    if (!terms.length) return true;
    if (searchScore({ title: item.title, description: [item.description, item.id].join(" ") }, query)) return true;
    // Keep partial text matches while requiring exact model and listing numbers.
    const content = searchable([item.title, item.description].join(" "));
    return terms.every(term => !/\d/.test(term) && content.includes(term));
  });
  const pageSize = 12;
  const lastPage = Math.max(1, Math.ceil(matches.length / pageSize));
  const currentPage = Math.min(page, lastPage);
  return {
    availableCategoryIds,
    types: AD_TYPE_VALUES.filter(type => types.has(type)),
    count: active.length,
    total: matches.length,
    page: currentPage,
    lastPage,
    items: matches.slice((currentPage - 1) * pageSize, currentPage * pageSize),
  };
}
