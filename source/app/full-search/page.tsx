import type { Metadata } from "next";
import { ListingsWithBanners } from "@/features/banners/listings-with-banners";
import type { Listing } from "@/features/listings/data";
import { getSearchFacets, searchProducts, type SearchFacet, type SearchFilters } from "@/features/search/api";
import { parseFilters } from "@/features/search/filter-url";
import { listProducts } from "@/features/listings/listing-api";
import { Suspense } from "react";
import { ListingFilterBar } from "@/features/listings/search-filters";
import Link from "next/link";
import { ImageOff } from "lucide-react";
import { getPhotoSearch, parsePhotoMatch, photoTokenPattern, type PhotoSearchResult } from "@/features/image-search/photo-search-api";
import { PhotoSearchResults } from "@/features/image-search/photo-search-results";
import type { PhotoMatch } from "@/features/image-search/search";

type SearchParams = Promise<{ title?: string; location?: string | string[]; metro?: string | string[]; photo?: string; match?: string; [filter: string]: string | string[] | undefined }>;

export const dynamic = "force-dynamic";

export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const params = await searchParams;
  const term = params.title?.trim();
  if (params.photo) return { title: "Şəkillə axtarış", robots: { index: false, follow: false } };
  return {
    title: term ? `${term} elanları` : "Elanlar",
    description: term ? `${term} üzrə elanlar Axtar.az-da` : "Axtar.az elanları",
    alternates: { canonical: "/full-search" },
    robots: { index: !term, follow: true },
  };
}

const photoPercent = (score: number) => Math.round(Math.min(1, Math.max(0, score)) * 100);
const hasFilters = (filters: SearchFilters) => Boolean(filters.categoryId || filters.priceFrom || filters.priceTo || filters.sortBy
  || Object.keys(filters.attrs ?? {}).length || Object.keys(filters.ranges ?? {}).length);

async function PhotoSearch({ token, term, match, locations, filters }: { token: string; term: string; match: number; locations: string[]; filters: SearchFilters }) {
  let result: PhotoSearchResult | null = null;
  let failed = false;
  try {
    result = await getPhotoSearch(token, term);
  } catch (error) {
    console.error("Photo search failed:", error);
    failed = true;
  }

  // The similar ads (score >= match, most similar first) go through the same filters as the word search:
  // search.axtar.az keeps only these ids, filters / sorts them and gives the dynamic filters of them
  let items: PhotoMatch[] = result?.items.filter(item => photoPercent(item.score) >= match
    && (!locations.length || locations.includes(item.location))) ?? [];
  let facets: SearchFacet[] = [];
  let filterFailed = false;
  if (items.length) {
    const ids = items.map(item => item.id);
    const scores = new Map(items.map(item => [item.id, item.score]));
    const [found, facetResult] = await Promise.allSettled([searchProducts("", ids.length, filters, ids), getSearchFacets("", filters, ids)]);
    if (found.status === "fulfilled") items = found.value.items.map(item => ({ ...item, score: scores.get(item.id) ?? 0 }));
    else if (hasFilters(filters)) { console.error("Photo search filters failed:", found.reason); filterFailed = true; items = []; }
    if (facetResult.status === "fulfilled") facets = facetResult.value;
    else console.error("Photo search filter list failed:", facetResult.reason);
  }

  return (
    <div className="page-shell-wide search-page">
      <Suspense><ListingFilterBar resultCount={items.length} facets={facets} filters={filters} /></Suspense>
      <div className="search-results">
        <h1 className="sr-only">Şəkillə axtarış{term ? `: ${term}` : ""}</h1>
        {filterFailed && <p className="empty-state" role="alert">Filtrlər hazırda işləmir, bir az sonra yenidən cəhd edin</p>}
        {result ? !filterFailed && <PhotoSearchResults token={token} keyword={term} match={match} items={items}/>
          : <div className="empty-state" role="alert" style={{ display: "grid", justifyItems: "center", gap: 10, padding: "48px 16px", textAlign: "center" }}>
            <ImageOff size={34} aria-hidden="true"/>
            <strong>{failed ? "Şəkil axtarışı hazırda işləmir, bir az sonra yenidən cəhd edin" : "Şəkillə axtarışın müddəti bitib (24 saat saxlanılır). Şəkli yenidən yüklə."}</strong>
            <Link href={term ? `/full-search?${new URLSearchParams({ title: term })}` : "/full-search"}>Şəkilsiz axtar</Link>
          </div>}
      </div>
    </div>
  );
}

export default async function SearchPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const term = params.title?.trim() || "";
  const locations = [params.location ?? []].flat().filter(Boolean);
  // ?photo={token}: search by photo (from the camera button of the search bar), words and similarity can be added
  if (params.photo && photoTokenPattern.test(params.photo)) {
    return <PhotoSearch token={params.photo} term={term} match={parsePhotoMatch(params.match)} locations={locations} filters={parseFilters(params)}/>;
  }

  // Typed words: the ads come from search.axtar.az (meilisearch). No words (category / filters only): from api.axtar.az.
  // The dynamic filters (form fields) of those ads come from search.axtar.az in both cases.
  const filters = parseFilters(params);
  let products: Listing[] = [];
  let facets: SearchFacet[] = [];
  let failed = false;
  const [found, facetResult] = await Promise.allSettled([term ? searchProducts(term, 60, filters) : listProducts(60, filters), getSearchFacets(term, filters)]);
  if (found.status === "fulfilled") products = found.value.items;
  else { console.error("Search failed:", found.reason); failed = true; }
  if (facetResult.status === "fulfilled") facets = facetResult.value;
  else console.error("Search filters failed:", facetResult.reason);
  const results = products.filter((item) => !locations.length || locations.includes(item.location));

  return (
    <div className="page-shell-wide search-page">
      <Suspense><ListingFilterBar resultCount={results.length} facets={facets} filters={filters} /></Suspense>
      <div className="search-results">
        <h1 className="sr-only">{term ? `${term} elanları` : "Elanlar"}</h1>
        {/* Banners of the panel placement "list_feed" after every N ads */}
        <ListingsWithBanners items={results} placement="list_feed" />
        {failed && <p className="empty-state" role="alert">Axtarış hazırda işləmir, bir az sonra yenidən cəhd edin</p>}
        {!failed && !results.length && <p className="empty-state">Elan tapılmadı</p>}
      </div>
    </div>
  );
}
