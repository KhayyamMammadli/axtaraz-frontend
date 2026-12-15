"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { SearchFilterBar, type FilterConfig, type FilterField, type FilterRanges } from "@/features/filters/search-filters";
import { useBusinessOptions } from "@/features/ownerships/use-business-options";
import type { SearchFacet, SearchFilters } from "@/features/search/api";
import { SORTS, filtersToQuery } from "@/features/search/filter-url";

const ALL = "Hamısı";
const RELEVANCE = "Uyğunluq";
const YES = "Bəli";
type SortKey = keyof typeof SORTS;

/**
 * Filters of the ads search: category and price are always there, the rest are the form fields of the ads shown
 * now (GET search/filters). Every change goes to the URL and the page searches again on the server.
 */
export function ListingFilterBar({ resultCount = 0, facets = [], filters = {} }: { resultCount?: number; facets?: SearchFacet[]; filters?: SearchFilters }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const leafCategories = useBusinessOptions("product-categories");
  // A top level category (the footer links) is not in the leaf list: it is put first, so it shows as selected
  const topCategories = useBusinessOptions("categories");
  const selectedTop = leafCategories.options.some(option => option.value === filters.categoryId)
    ? [] : topCategories.options.filter(option => option.value === filters.categoryId);
  const categories = { ...leafCategories, options: [...selectedTop, ...leafCategories.options] };
  const categoryLabel = categories.options.find(option => option.value === filters.categoryId)?.label;

  const fields: FilterField[] = [
    { key: "sort", label: "Çeşidlə", icon: "sort", options: [RELEVANCE, ...Object.values(SORTS)], allOption: RELEVANCE },
    {
      key: "category", label: "Kateqoriya", icon: "category", expandable: true, options: [ALL, ...categories.options.map(option => option.label)],
      status: categories.loading ? "Kateqoriyalar yüklənir…" : categories.error || undefined, retry: categories.error ? categories.retry : undefined,
    },
    { key: "price", label: "Qiymət", options: [], type: "price", toolbar: false },
    ...facets.map<FilterField>(facet => {
      if (facet.kind === "range") return { key: `r${facet.id}`, label: facet.title, options: [], type: "range", toolbar: false, rangeHint: { min: facet.min !== undefined ? String(facet.min) : undefined, max: facet.max !== undefined ? String(facet.max) : undefined } };
      const values = (facet.options ?? []).map(option => option.value);
      if (facet.kind === "color") return { key: `a${facet.id}`, label: facet.title, options: [ALL, ...values], type: "colors", swatches: values, multiple: true, toolbar: false };
      if (facet.kind === "boolean") return { key: `a${facet.id}`, label: facet.title, options: [ALL, YES], multiple: true };
      return { key: `a${facet.id}`, label: facet.title, options: [ALL, ...values], multiple: true, expandable: values.length > 8 };
    }),
  ];
  const config: FilterConfig = { fields };
  const booleanValue = (fieldId: string) => facets.find(facet => String(facet.id) === fieldId && facet.kind === "boolean")?.options?.[0]?.value;

  const initialValues: Record<string, string[]> = {};
  if (filters.sortBy) initialValues.sort = [SORTS[filters.sortBy]];
  if (categoryLabel) initialValues.category = [categoryLabel];
  for (const [field, values] of Object.entries(filters.attrs ?? {})) {
    const yes = booleanValue(field);
    initialValues[`a${field}`] = yes ? values.filter(value => value === yes).map(() => YES) : values;
  }
  const initialRanges: FilterRanges = {};
  if (filters.priceFrom || filters.priceTo) initialRanges.price = { min: filters.priceFrom ?? "", max: filters.priceTo ?? "" };
  for (const [field, range] of Object.entries(filters.ranges ?? {})) initialRanges[`r${field}`] = { min: range.min ?? "", max: range.max ?? "" };

  function apply(values: Record<string, string[]>, ranges: FilterRanges) {
    const sort = Object.entries(SORTS).find(([, label]) => label === values.sort?.[0])?.[0] as SortKey | undefined;
    const next: SearchFilters = {
      sortBy: sort,
      categoryId: values.category?.[0] ? categories.options.find(option => option.label === values.category[0])?.value : undefined,
      priceFrom: ranges.price?.min.trim() || undefined,
      priceTo: ranges.price?.max.trim() || undefined,
      attrs: {},
      ranges: {},
    };
    for (const [key, selected] of Object.entries(values)) {
      const field = /^a(\d+)$/.exec(key)?.[1];
      if (!field || !selected.length) continue;
      const yes = booleanValue(field);
      next.attrs![field] = yes ? (selected.includes(YES) ? [yes] : []) : selected;
    }
    for (const [key, range] of Object.entries(ranges)) {
      const field = /^r(\d+)$/.exec(key)?.[1];
      if (field && (range.min.trim() || range.max.trim())) next.ranges![field] = { min: range.min.trim() || undefined, max: range.max.trim() || undefined };
    }
    // a category change shows other ads: their own form fields replace the old ones
    if (next.categoryId !== filters.categoryId) { next.attrs = {}; next.ranges = {}; }
    const query = filtersToQuery(new URLSearchParams(searchParams.toString()), next);
    // On /category/{slug} the same category stays on that page (its id is not put in the query); another category goes
    // through /full-search?category={id}, which redirects to the slug page of it
    if (pathname.startsWith("/category/") && next.categoryId && next.categoryId === filters.categoryId) {
      const own = new URLSearchParams(query);
      own.delete("category");
      const rest = own.toString();
      router.push(rest ? `${pathname}?${rest}` : pathname, { scroll: false });
      return;
    }
    router.push(query ? `/full-search?${query}` : "/full-search", { scroll: false });
  }

  return <SearchFilterBar key={`${searchParams.toString()}|${categoryLabel ?? ""}|${facets.map(facet => facet.id).join(",")}`}
    resultCount={resultCount} config={config} initialValues={initialValues} initialRanges={initialRanges} onApply={apply}/>;
}
