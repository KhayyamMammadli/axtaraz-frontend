"use client";

import { useEffect, useMemo, useState, useTransition, type ReactNode } from "react";
import { HybridListings, type SearchGrid } from "@/components/hybrid-listings";
import { searchSubscriptionsEnabled } from "@/features/plus/availability";
import { SubscriptionEditor } from "@/features/plus/subscription-editor";
import { Subscribe, type ListingSubscription } from "@/features/plus/subscription";
import { subscriptionTarget } from "@/features/plus/tracking";
import { useSession } from "@/features/auth/session";
import { historyKeyFor, rememberSearch } from "@/features/search/recent-searches";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { withRouteCategory } from "@/features/categories/category-route";
import { choiceLabel, rangeText } from "@/features/filters/filter-panel";
import { SearchFilterBar, type FilterRanges } from "@/features/filters/search-filters";
import { useBusinessOptions } from "@/features/ownerships/use-business-options";
import { usePlaces } from "@/features/listings/use-places";
import type { SearchFacet, SearchFilters } from "@/features/search/api";
import { mergeServiceTopics } from "@/features/search/service-filters";
import { listingFilterQuery, listingFilterSelection } from "./listing-filter-url";
import { listingFilterConfig } from "./listing-filter-config";
import { pruneDependentFilters, toggleFilterValue } from "@/features/filters/filter-selection";
import { SubcategoryStrip, type CategoryNavigation } from "./subcategory-strip";
import { productTypeStrip } from "./product-type-strip";
import type { ListingFilterSources } from "./listing-filter-fields";

// A late response belongs to one search only. Preserve any drafts opened while it was in flight.
function useListingFacets(source: SearchFacet[] | Promise<SearchFacet[]>) {
  const [resolved, setResolved] = useState<{ source: Promise<SearchFacet[]>; fields: SearchFacet[] }>();
  useEffect(() => {
    if (Array.isArray(source)) return;
    let active = true;
    source.then(fields => { if (active) setResolved({ source, fields }); });
    return () => { active = false; };
  }, [source]);
  if (Array.isArray(source)) return source;
  return resolved?.source === source ? resolved.fields : [];
}

/** Static and dynamic listing filters. The URL keeps the applied selection for both text and photo search. */
export function ListingFilterBar({ resultCount = 0, facets: source = [], filters: appliedFilters = {},
  categoryTitle, navigation, subscription, children, results, previewAvailable = true, ...sources
}: ListingFilterSources & {
  results?: SearchGrid;
  resultCount?: number;
  facets?: SearchFacet[] | Promise<SearchFacet[]>;
  filters?: SearchFilters;
  categoryTitle?: string;
  navigation?: CategoryNavigation;
  subscription?: ListingSubscription;
  children?: ReactNode;
  previewAvailable?: boolean;
}) {
  const filters = mergeServiceTopics(appliedFilters);
  const facets = useListingFacets(source);
  const router = useRouter();
  const { customer, loading, error } = useSession();
  const urlParams = useSearchParams();
  const pathname = usePathname();
  // On /category/{slug} the category is in the path: the query is read (and compared) with its id
  const searchParams = useMemo(() => withRouteCategory(urlParams, pathname, appliedFilters.categoryId), [urlParams, pathname, appliedFilters.categoryId]);
  const leafCategories = useBusinessOptions("product-categories");
  const topCategories = useBusinessOptions("categories");
  const selection = listingFilterSelection(filters, searchParams);
  const places = usePlaces("cities", selection.domesticLocations);
  const stations = usePlaces("subways/1", selection.showMetro);
  const bakuTitle = places.data.find(place => place.id === 1)?.title ?? "Bakı";
  const config = listingFilterConfig({
    filters, facets, sources, categoryTitle, leafCategories, topCategories, places, stations, selection, bakuTitle,
  });
  const { initialValues, initialRanges } = selection;
  const currentQuery = searchParams.toString();
  const [pending, start] = useTransition();
  // Broad category pages already expose their children. A field from just one
  // of those branches (e.g. stationery in Home) must not displace its siblings.
  const types = navigation && !navigation.items.some(item => !item.photoKey)
    ? productTypeStrip(config.fields, initialValues)
    : undefined;
  // Use the labels shown in the filters for both history and saved searches.
  function filterDetails(values: Record<string, string[]>, ranges: FilterRanges) {
    return config.fields.flatMap(field => {
      const { key, label } = field;
      if (key.startsWith("r") && (ranges[key]?.min || ranges[key]?.max)) {
        return [label + " " + rangeText(field, ranges[key], values)];
      }
      if (!key.startsWith("a") || key === "adType" || field.type === "text" || !values[key]?.length) return [];
      const names = values[key].map(value => choiceLabel(field, value));
      return [names.every(name => /^\d+$/.test(name)) ? label + " " + names.join(", ") : names.join(", ")];
    }).join(" · ");
  }

  function filterQuery(values: Record<string, string[]>, ranges: FilterRanges) {
    return listingFilterQuery(appliedFilters, currentQuery, bakuTitle, values, ranges);
  }

  function apply(values: Record<string, string[]>, ranges: FilterRanges) {
    const query = filterQuery(values, ranges);
    if (query === currentQuery) return;
    const href = query ? `/full-search?${query}` : "/full-search";
    if (!loading && !error && searchParams.get("title")) {
      const sameCategory = values.category?.[0] === filters.categoryId;
      const details = sameCategory ? filterDetails(values, ranges) : undefined;
      rememberSearch(historyKeyFor(customer?.id), href, sameCategory ? categoryTitle : undefined, details);
    }
    router.push(href, { scroll: false });
  }

  async function getPreviewCount(values: Record<string, string[]>, ranges: FilterRanges, signal: AbortSignal) {
    const response = await fetch(`/api/search/result-count?${filterQuery(values, ranges)}`, { signal, cache: "no-store" });
    if (!response.ok) throw new Error("Nəticə sayı yüklənmədi.");
    const payload = await response.json();
    if (!Number.isSafeInteger(payload.count) || payload.count < 0) throw new Error("Nəticə sayı düzgün deyil.");
    return payload.count as number;
  }

  function chooseType(value: string) {
    if (!types || pending) return;
    const next = toggleFilterValue(initialValues, types.field, value);
    start(() => apply(...pruneDependentFilters(config.fields, next, initialRanges, types.field.key)));
  }

  const target = searchSubscriptionsEnabled && subscription
    ? subscriptionTarget(subscription.href, categoryTitle, filterDetails(initialValues, initialRanges))
    : undefined;
  const editId = searchSubscriptionsEnabled ? searchParams.get("editSearch") : null;
  const heading = <div className="listing-category-title">
    {navigation ? navigation.heading : <h2>Elanlar</h2>}
    {!editId && subscription && target && <Subscribe key={target.href} target={target} hits={subscription.hits} partial={subscription.partial} />}
  </div>;
  return <>
    {(navigation || target) && <div className="listing-category-heading">
      {navigation ? <SubcategoryStrip key={navigation.parentId} {...navigation} heading={heading} types={types} pending={pending} onSelect={chooseType} /> : heading}
    </div>}
    {children}
    {editId && <SubscriptionEditor key={editId + target?.href} id={editId} target={target} search={subscription} pending={pending}/>}
    <SearchFilterBar key={results?.scope ?? currentQuery}
      renderResults={results ? sort => <div className="search-results"><HybridListings {...results} sort={sort}/></div> : undefined}
      resultCount={resultCount} showResultCount={previewAvailable} config={config} showDesktopCount={Boolean(filters.categoryId) && previewAvailable}
      initialValues={initialValues} initialRanges={initialRanges} onApply={apply}
      priceFormParams={[...searchParams.entries()].filter(([key]) => key !== "price_from" && key !== "price_to")}
      getPreviewCount={previewAvailable ? getPreviewCount : undefined}/>
  </>;
}
