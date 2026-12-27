import { courseInfo, type CourseInfo } from "./business-activity";
import { publicNumber } from "@/features/search/public-number";
import { AD_TYPE_VALUES, parseAdType, type AdType } from "@/features/listings/ad-types";
import { listingScorer } from "@/features/search/search-relevance";
import type { Listing } from "@/features/listings/data";
import type { ListingProduct } from "@/features/listings/api";

// A route change appends a batch to the existing grid. The client controls
// how many of these available cards are visible at each scroll position.
const businessBatchSize = 50;

export type BusinessFilters = {
  page: number;
  query: string;
  categoryIds?: number[];
  adType?: AdType;
};

// Local offers have a real card and slug, but no API product ID or chat recipient.
export type LocalOffer = Pick<ListingProduct, "title" | "description" | "category_id" | "category" | "status" | "ad_type"> & {
  card: Listing;
};

export function localBusinessOffers(rows: LocalOffer[], filters: BusinessFilters) {
  const { items, ...summary } = filterBusinessInventory(rows, filters);
  return { ...summary, items: items.map(row => row.card), contacts: [], discounts: [], listingViews: null,
    catalog: rows.map(row => row.card), groups: [], asOf: Date.now() };
}

function searchable(value: string) {
  return value.toLocaleLowerCase("az").normalize("NFD").replace(/\p{M}/gu, "").replace(/ı/g, "i").replace(/ə/g, "e");
}

// Keep the navigation stable as the customer changes filters. Only the result count is scoped.
export function filterBusinessInventory<T extends ListingProduct | LocalOffer>(products: T[], { categoryIds, query, adType, page }: BusinessFilters) {
  const allowed = categoryIds && new Set(categoryIds);
  const terms = searchable(query).split(/\s+/).filter(Boolean);
  const score = listingScorer(query);
  const ranks = new Map<T, number>();
  const availableCategoryIds = new Set<number>();
  const types = new Set<AdType>();
  const categoryCounts = new Map<number, number>();
  const typeCounts = new Map<AdType, number>();
  const active = products.filter(item => !item.status || item.status.toLowerCase() === "active");
  // A home-page search must not clear the schedule or the course directory.
  const courses: Record<number, CourseInfo> = {};
  const matches = active.filter(item => {
    if (!("card" in item)) {
      const course = courseInfo(item.description);
      if (course) courses[item.id] = course;
    }
    const id = Number(item.category_id ?? item.category?.id);
    if (Number.isSafeInteger(id) && id > 0) availableCategoryIds.add(id);
    const type = parseAdType(item.ad_type);
    types.add(type);
    const rank = terms.length ? score({
      title: item.title, categoryId: id, category: item.category?.title, adType: type,
      mobileNumber: "card" in item ? undefined : publicNumber(item),
      description: "card" in item ? item.description : [item.description, item.id].join(" "),
    }) : 0;
    if (terms.length && !rank) {
      const content = searchable([item.title, item.description].join(" "));
      if (!terms.every(term => !/\d/.test(term) && content.includes(term))) return false;
    }
    if (terms.length) ranks.set(item, rank);
    const fitsCategory = !allowed || allowed.has(id);
    const fitsType = !adType || type === adType;
    if (fitsCategory) typeCounts.set(type, (typeCounts.get(type) ?? 0) + 1);
    if (fitsType && availableCategoryIds.has(id)) categoryCounts.set(id, (categoryCounts.get(id) ?? 0) + 1);
    return fitsCategory && fitsType;
  });
  if (terms.length) matches.sort((a, b) => (ranks.get(b) ?? 0) - (ranks.get(a) ?? 0));
  const lastPage = Math.max(1, Math.ceil(matches.length / businessBatchSize));
  const currentPage = Number.isSafeInteger(page) && page > 0 ? Math.min(page, lastPage) : 1;
  return {
    availableCategoryIds, categoryCounts, typeCounts, courses,
    types: AD_TYPE_VALUES.filter(type => types.has(type)),
    count: active.length,
    total: matches.length,
    page: currentPage,
    lastPage,
    items: matches.slice(0, currentPage * businessBatchSize),
  };
}
