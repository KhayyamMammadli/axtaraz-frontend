import type { Metadata } from "next";
import { ListingsWithBanners } from "@/features/banners/listings-with-banners";
import { getSearchFacets, searchProducts, type SearchFacet, type SearchFilters } from "@/features/search/api";
import { parseFilters } from "@/features/search/filter-url";
import { getListingResults, listingSearchContext, selectedApartmentTransactions, withoutApartmentTransaction } from "@/features/search/listing-results";
import { apartmentTransaction } from "@/features/search/apartment-transaction";
import { audioProductType } from "@/features/search/audio-product-types";
import { getListingCategoryPath } from "@/features/listings/catalog-api";
import { categoryHref, REAL_ESTATE_CATEGORY, type CatalogCategory } from "@/features/listings/catalog-tree";
import { ListingCategoryScope } from "@/features/listings/category-scope";
import { Suspense } from "react";
import { ListingFilterBar } from "@/features/listings/search-filters";
import Link from "next/link";
import { ChevronRight, ImageOff } from "lucide-react";
import { getPhotoSearch, parsePhotoMatch, photoTokenPattern, type PhotoSearchResult } from "@/features/image-search/photo-search-api";
import { PhotoSearchResults } from "@/features/image-search/photo-search-results";
import type { PhotoMatch } from "@/features/image-search/search";

type SearchParams = Promise<{ title?: string; location?: string | string[]; metro?: string | string[]; photo?: string; match?: string; [filter: string]: string | string[] | undefined }>;

export const dynamic = "force-dynamic";

export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const params = await searchParams;
  const { term } = listingSearchContext(params);
  if (params.photo) return { title: "Şəkillə axtarış", robots: { index: false, follow: false } };
  const category = (await getListingCategoryPath(parseFilters(params).categoryId)).at(-1);
  return {
    title: category ? `${category.title}${term ? ` · ${term}` : ""}` : term ? `${term} elanları` : "Elanlar",
    description: category ? `${category.title} üzrə elanlar Axtar.az-da` : term ? `${term} üzrə elanlar Axtar.az-da` : "Axtar.az elanları",
    alternates: { canonical: "/full-search" },
    robots: { index: !term, follow: true },
  };
}

function CategoryHeading({ path, category }: { path: CatalogCategory[]; category: CatalogCategory }) {
  return <div className="listing-category-heading">
    {path.length > 1 && <nav aria-label="Kateqoriya yolu" className="listing-category-path">
      {path.slice(0, -1).map(parent => <span key={parent.id}>
        <Link href={categoryHref(parent.id)} prefetch={false}>{parent.title}</Link>
        <ChevronRight size={14} aria-hidden="true"/>
      </span>)}
    </nav>}
    <h1>{category.title}</h1>
    {category.children.length > 0 && <nav aria-label="Alt kateqoriyalar" className="listing-category-children">
      {category.children.map(child => <Link key={child.id} href={categoryHref(child.id)} prefetch={false}>{child.title}</Link>)}
    </nav>}
  </div>;
}

const photoPercent = (score: number) => Math.round(Math.min(1, Math.max(0, score)) * 100);
const hasFilters = (filters: SearchFilters) => Boolean(filters.categoryId || filters.priceFrom || filters.priceTo || filters.sortBy
  || filters.audioType || Object.keys(filters.attrs ?? {}).length || Object.keys(filters.ranges ?? {}).length);

async function PhotoSearch({ token, term, match, locations, filters, category }: { token: string; term: string; match: number; locations: string[]; filters: SearchFilters; category?: CatalogCategory }) {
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
  const transactions = selectedApartmentTransactions(filters);
  if (items.length) {
    const ids = items.map(item => item.id);
    const scores = new Map(items.map(item => [item.id, item.score]));
    const upstreamFilters = transactions.length ? withoutApartmentTransaction(filters) : filters;
    const [found, facetResult] = await Promise.allSettled([searchProducts("", ids.length, upstreamFilters, ids), getSearchFacets("", filters, ids)]);
    if (found.status === "fulfilled") items = found.value.items.map(item => ({ ...item, score: scores.get(item.id) ?? 0 }));
    else if (hasFilters(filters)) { console.error("Photo search filters failed:", found.reason); filterFailed = true; items = []; }
    if (facetResult.status === "fulfilled") facets = facetResult.value;
    else console.error("Photo search filter list failed:", facetResult.reason);
  }

  if (filters.audioType) items = items.filter(item => audioProductType(item.title, item.audioTypeFieldValue) === filters.audioType);
  if (transactions.length) items = items.filter(item => {
    const transaction = apartmentTransaction(item);
    return transaction !== undefined && transactions.includes(transaction);
  });

  return (
    <div className="page-shell-wide search-page">
      {category && <ListingCategoryScope id={category.id} title={category.title} />}
      <Suspense><ListingFilterBar resultCount={items.length} facets={facets} filters={filters} categoryTitle={category?.title} previewAvailable={false} /></Suspense>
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
  const { term, locations } = listingSearchContext(params);
  const filters = parseFilters(params);
  // ?photo={token}: search by photo (from the camera button of the search bar), words and similarity can be added
  if (params.photo && photoTokenPattern.test(params.photo)) {
    const category = (await getListingCategoryPath(filters.categoryId)).at(-1);
    return <PhotoSearch token={params.photo} term={term} match={parsePhotoMatch(params.match)} locations={locations} filters={filters} category={category}/>;
  }

  const [found, facetResult, breadcrumbs] = await Promise.allSettled([
    getListingResults(term, filters, locations), getSearchFacets(term, filters), getListingCategoryPath(filters.categoryId),
  ]);
  if (found.status === "rejected") console.error("Search failed:", found.reason);
  if (facetResult.status === "rejected") console.error("Search filters failed:", facetResult.reason);
  const result = found.status === "fulfilled" ? found.value : null;
  const categoryPath = breadcrumbs.status === "fulfilled" ? breadcrumbs.value : [];
  const category = categoryPath.at(-1);
  const realEstate = categoryPath[0]?.id === REAL_ESTATE_CATEGORY;
  const transactions = selectedApartmentTransactions(filters);
  // These legacy electronics fields can be inherited through the generic listings group.
  const facets = facetResult.status === "fulfilled"
    ? facetResult.value.filter(facet => !realEstate || (facet.id !== 1 && facet.id !== 2)) : [];

  return (
    <div className="page-shell-wide search-page">
      {category && <><ListingCategoryScope id={category.id} title={category.title} /><CategoryHeading path={categoryPath} category={category} /></>}
      <Suspense><ListingFilterBar resultCount={result?.count} facets={facets} filters={filters} categoryTitle={category?.title} audioTypes={result?.audioTypes} previewAvailable={Boolean(result)} /></Suspense>
      <div className="search-results">
        {!category && <h1 className="sr-only">{term ? `${term} elanları` : "Elanlar"}</h1>}
        {/* Banners of the panel placement "list_feed" after every N ads */}
        <ListingsWithBanners items={result?.items ?? []} placement="list_feed" />
        {!result && <p className="empty-state" role="alert">Axtarış hazırda işləmir, bir az sonra yenidən cəhd edin</p>}
        {result && !result.items.length && <p className="empty-state">
          {transactions.length ? "Bu elan növünə uyğun mənzil tapılmadı." : "Elan tapılmadı"}
        </p>}
      </div>
    </div>
  );
}
