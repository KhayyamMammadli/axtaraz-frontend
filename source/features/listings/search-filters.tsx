"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { SearchFilterBar, type FilterConfig, type FilterField, type FilterRanges } from "@/features/filters/search-filters";
import { useBusinessOptions } from "@/features/ownerships/use-business-options";
import type { SearchFacet, SearchFilters } from "@/features/search/api";
import { SORTS, filtersToQuery, isSearchSort } from "@/features/search/filter-url";

const ALL = "Hamısı";
const RELEVANCE = "Uyğunluq";

function facetField(facet: SearchFacet, selected: string[]): FilterField {
  if (facet.kind === "range") {
    return {
      key: `r${facet.id}`, label: facet.title, options: [], type: "range", toolbar: false,
      rangeHint: { min: facet.min?.toString(), max: facet.max?.toString() },
    };
  }

  const options = facet.kind === "boolean" ? facet.options?.slice(0, 1) ?? [] : facet.options ?? [];
  const values = [...new Set([...options.map(option => option.value), ...selected])];
  const valueLabels = Object.fromEntries(options.map(option => [option.value, option.label || option.value]));
  const yes = facet.kind === "boolean" ? options[0]?.value : undefined;
  if (yes !== undefined) valueLabels[yes] = "Bəli";

  const field: FilterField = { key: `a${facet.id}`, label: facet.title, options: [ALL, ...values], valueLabels, multiple: true };
  if (facet.kind === "color") return { ...field, type: "colors", swatches: options.map(option => option.value), toolbar: false };
  return { ...field, expandable: values.length > 8 };
}

/** Static and dynamic listing filters. The URL keeps the applied selection for both text and photo search. */
export function ListingFilterBar({ resultCount = 0, facets = [], filters = {} }: { resultCount?: number; facets?: SearchFacet[]; filters?: SearchFilters }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const leafCategories = useBusinessOptions("product-categories");
  const topCategories = useBusinessOptions("categories");
  // Keep a selected top-level or not-yet-loaded category in the controls.
  const selectedTop = leafCategories.options.some(option => option.value === filters.categoryId)
    ? [] : topCategories.options.filter(option => option.value === filters.categoryId);
  const categoryOptions = [...selectedTop, ...leafCategories.options];
  const categoryIds = categoryOptions.map(option => option.value);
  const categoryLabels = Object.fromEntries(categoryOptions.map(option => [option.value, option.label]));
  if (filters.categoryId && !categoryIds.includes(filters.categoryId)) {
    categoryIds.unshift(filters.categoryId);
    categoryLabels[filters.categoryId] = `#${filters.categoryId}`;
  }

  const fields: FilterField[] = [
    { key: "sort", label: "Çeşidlə", icon: "sort", options: [RELEVANCE, ...Object.keys(SORTS)], valueLabels: SORTS, allOption: RELEVANCE },
    {
      key: "category", label: "Kateqoriya", icon: "category", expandable: true, options: [ALL, ...categoryIds], valueLabels: categoryLabels,
      status: leafCategories.loading ? "Kateqoriyalar yüklənir…" : leafCategories.error || undefined,
      retry: leafCategories.error ? leafCategories.retry : undefined,
    },
    { key: "price", label: "Qiymət", options: [], type: "price", toolbar: false },
    ...facets.map(facet => facetField(facet, filters.attrs?.[facet.id] ?? [])),
  ];

  // An applied filter can still be removed when its facet is omitted from the current results.
  const fieldKeys = new Set(fields.map(field => field.key));
  for (const [id, selected] of Object.entries(filters.attrs ?? {})) {
    if (selected.length && !fieldKeys.has(`a${id}`)) {
      fields.push({ key: `a${id}`, label: `Filtr #${id}`, options: [ALL, ...selected], multiple: true });
    }
  }
  for (const id of Object.keys(filters.ranges ?? {})) {
    if (!fieldKeys.has(`r${id}`)) {
      fields.push({ key: `r${id}`, label: `Filtr #${id}`, options: [], type: "range", toolbar: false });
    }
  }
  const config: FilterConfig = { fields };

  const initialValues: Record<string, string[]> = {};
  if (filters.sortBy) initialValues.sort = [filters.sortBy];
  if (filters.categoryId) initialValues.category = [filters.categoryId];
  for (const [field, values] of Object.entries(filters.attrs ?? {})) initialValues[`a${field}`] = values;

  const initialRanges: FilterRanges = {};
  if (filters.priceFrom || filters.priceTo) initialRanges.price = { min: filters.priceFrom ?? "", max: filters.priceTo ?? "" };
  for (const [field, range] of Object.entries(filters.ranges ?? {})) initialRanges[`r${field}`] = { min: range.min ?? "", max: range.max ?? "" };

  function apply(values: Record<string, string[]>, ranges: FilterRanges) {
    const sort = values.sort?.[0];
    const next: SearchFilters = {
      sortBy: isSearchSort(sort) ? sort : undefined,
      categoryId: values.category?.[0],
      priceFrom: ranges.price?.min.trim() || undefined,
      priceTo: ranges.price?.max.trim() || undefined,
    };

    // A category change replaces the old category's form fields.
    if (next.categoryId === filters.categoryId) {
      next.attrs = {};
      next.ranges = {};
      for (const [key, selected] of Object.entries(values)) {
        const field = /^a(\d+)$/.exec(key)?.[1];
        if (field && selected.length) next.attrs[field] = selected;
      }
      for (const [key, range] of Object.entries(ranges)) {
        const field = /^r(\d+)$/.exec(key)?.[1];
        const min = range.min.trim() || undefined;
        const max = range.max.trim() || undefined;
        if (field && (min || max)) next.ranges[field] = { min, max };
      }
    }

    const current = searchParams.toString();
    const query = filtersToQuery(new URLSearchParams(current), next);
    if (query !== current) router.push(query ? `/full-search?${query}` : "/full-search", { scroll: false });
  }

  return <SearchFilterBar key={`${searchParams.toString()}|${facets.map(facet => facet.id).join(",")}`}
    resultCount={resultCount} config={config} initialValues={initialValues} initialRanges={initialRanges} onApply={apply}/>;
}
