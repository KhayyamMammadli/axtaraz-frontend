"use client";

import { useCallback, useEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { ListingsWithBanners } from "@/features/banners/listings-with-banners";
import { ListingFilterBar } from "@/features/listings/search-filters";
import { useHybridList } from "@/components/hybrid-list";
import { listingBusinessId, toListing, type ListingProduct } from "@/features/listings/listing-row";
import type { Listing } from "@/features/listings/data";
import { RelaxSearch, RetrySearch } from "./search-feedback";
import { withoutPrice } from "./listing-constraints";
import { descriptionHit, listingQuery, orderListingMatches } from "./search-relevance";
import { fetchSearchFacets, fetchSearchPage, type SearchRow } from "./browser-search";
import type { SearchFacet, SearchFilters } from "./filter-params";

const perPage = 60;

type FilterBarProps = Omit<ComponentProps<typeof ListingFilterBar>, "facets" | "resultCount" | "children" | "filters" | "previewAvailable">;
type Recovery = ComponentProps<typeof RelaxSearch>["options"];

type State = { scope: string; items: Listing[]; total: number; page: number; lastPage: number; status: "loading" | "ready" | "failed" };

/**
 * Results of a typed search, loaded by the BROWSER from api.axtar.az (/listings/products + /listings/filters are XHR
 * calls of the visitor, not of the Next.js server). The server page only renders the frame (app/full-search/page.tsx).
 */
export function BrowserSearchResults({ term, filters, scope, cities, filterBar, tools, emptyMessage, recovery, heading }: {
  term: string;
  filters: SearchFilters;
  scope: string;
  /** city id -> title (the rows carry city ids only) */
  cities: Record<number, string>;
  filterBar: FilterBarProps;
  tools?: ReactNode;
  emptyMessage: string;
  recovery: Recovery;
  heading?: ReactNode;
}) {
  const { text, type } = listingQuery(term);
  // The typed words go to the api as they are (search logs), it takes the price phrase out by itself
  const words = withoutPrice(text);
  const searchFilters: SearchFilters = filters.adTypes || !type ? filters : { ...filters, adTypes: [type] };
  const key = JSON.stringify([text, searchFilters]);
  const [state, setState] = useState<State>({ scope: key, items: [], total: 0, page: 0, lastPage: 1, status: "loading" });
  const [facets, setFacets] = useState<SearchFacet[]>([]);
  const [attempt, setAttempt] = useState(0);
  const loading = useRef<AbortController | null>(null);
  const current = state.scope === key ? state : { scope: key, items: [], total: 0, page: 0, lastPage: 1, status: "loading" as const };

  const toCards = useCallback((rows: SearchRow[]) => {
    const cards = rows.map(row => {
      const product = row as unknown as ListingProduct;
      const cityId = Number(product.city_id);
      const listing = toListing(product, cities[cityId] ?? "", searchFilters.categoryId);
      const business = listingBusinessId(product);
      if (business !== undefined) {
        const name = product.ownership?.title?.trim();
        if (name) listing.business = { id: business, name };
        listing.sellerType = "business";
      } else if (product.ownership_id === null || (product.ownership_id === undefined && product.ownership === null)) {
        listing.sellerType = "individual";
      }
      return { ...listing, searchExcerpt: descriptionHit(listing, words) };
    });
    return searchFilters.sortBy ? cards : orderListingMatches(cards, words);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, cities]);

  const load = useCallback((page: number) => {
    loading.current?.abort();
    const controller = new AbortController();
    loading.current = controller;
    setState(previous => ({ ...(previous.scope === key ? previous : { scope: key, items: [], total: 0, page: 0, lastPage: 1 }), status: "loading" }));
    fetchSearchPage(text, searchFilters, page, perPage, controller.signal).then(result => {
      if (controller.signal.aborted) return;
      const cards = toCards(result.rows);
      setState(previous => {
        const base = previous.scope === key && page > 1 ? previous.items : [];
        const seen = new Set(base.map(item => item.id));
        return { scope: key, items: [...base, ...cards.filter(item => !seen.has(item.id))], total: result.total, page, lastPage: result.lastPage, status: "ready" };
      });
    }).catch(() => {
      if (!controller.signal.aborted) setState(previous => ({ ...previous, scope: key, status: "failed" }));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, toCards]);

  useEffect(() => {
    load(1);
    const controller = new AbortController();
    fetchSearchFacets(text, searchFilters, controller.signal).then(setFacets, () => setFacets([]));
    return () => { controller.abort(); loading.current?.abort(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, attempt]);

  const nextPage = current.status === "ready" && current.page < current.lastPage ? current.page + 1 : undefined;
  const { limit, controls } = useHybridList({
    scope, available: current.items.length, total: current.total, nextPage,
    loadMore: () => nextPage && load(nextPage), loading: current.status === "loading" && current.page > 0,
    error: current.status === "failed" && current.page > 0 ? "Növbəti elanlar yüklənmədi." : undefined,
  });

  const first = current.page === 0;
  return <>
    <ListingFilterBar {...filterBar} filters={filters} facets={facets} resultCount={current.total} previewAvailable={!first}>
      {tools}
    </ListingFilterBar>
    <div className="search-results" aria-busy={current.status === "loading"}>
      {heading}
      {current.items.length > 0 && <>
        <ListingsWithBanners items={current.items.slice(0, limit)} placement="list_feed" />
        {controls}
      </>}
      {first && current.status === "loading" && <div className="empty-state" role="status">Axtarılır…</div>}
      {first && current.status === "failed" && <div onClickCapture={() => setAttempt(value => value + 1)}><RetrySearch /></div>}
      {current.status === "ready" && !current.items.length && <div className="empty-state" role="status">
        {emptyMessage}
        <RelaxSearch key={scope} options={recovery} />
      </div>}
    </div>
  </>;
}
