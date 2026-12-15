import type { Metadata } from "next";
import { ListingsWithBanners } from "@/features/banners/listings-with-banners";
import { getSearchFacets, searchProducts, type SearchFacet, type SearchFilters } from "@/features/search/api";
import { filtersToQuery, parseFilters, type UrlParams } from "@/features/search/filter-url";
import { matchesDiscovery, withoutDiscoveryFilters } from "@/features/search/discovery-filters";
import { topics, topicLinks } from "@/features/search/discovery-topics";
import { catalogMatcher, hasCatalogSelection, withoutCatalogFilters } from "@/features/search/catalog-filters";
import { getCatalogFilters, getElectronicsCatalog, getListingResults, getServiceCatalog, listingLocationMatcher, listingSearchContext, matchesPrice } from "@/features/search/listing-results";
import { electronicsInventory, withoutElectronicsFilters } from "@/features/search/electronics-filters";
import { SERVICES_CATEGORY, serviceInventory, withoutServiceFilters } from "@/features/search/service-filters";
import { propertyMatches, selectedPropertyFilters, withoutPropertyFilters } from "@/features/search/property-filter-values";
import { FOREIGN_PROPERTY_CATEGORY, isDomesticPropertyCategory, isPropertyCategory } from "@/features/search/property-filter-fields";
import { getTransportOptionCatalog } from "@/features/search/transport-filter-catalog";
import { isTransportCategory } from "@/features/search/transport-filter-fields";
import { selectedTransportFilters, transportFilterOptions, transportMatches, withoutTransportFilters } from "@/features/search/transport-filter-values";
import { AUDIO_VIDEO_CATEGORY, audioProductType, audioProductTypeOptions } from "@/features/search/audio-product-types";
import { getListingCategoryPath } from "@/features/listings/catalog-api";
import { categoryHref, type CatalogCategory } from "@/features/listings/catalog-tree";
import { ListingCategoryScope, type CategoryBack } from "@/features/listings/category-scope";
import { Suspense } from "react";
import { ListingFilterBar } from "@/features/listings/search-filters";
import { RegistrationPlateSearch } from "@/features/listings/registration-plate-search";
import { plateFromListing, plateMatches, REGISTRATION_PLATES_CATEGORY } from "@/features/listings/registration-plates";
import { MobileNumberSearch } from "@/features/listings/mobile-number-search";
import { MOBILE_NUMBERS_CATEGORY, mobileNumberMatches } from "@/features/listings/mobile-numbers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ImageOff } from "lucide-react";
import { getPhotoSearch, parsePhotoMatch, photoTokenPattern, type PhotoSearchResult } from "@/features/image-search/photo-search-api";
import { PhotoSearchResults } from "@/features/image-search/photo-search-results";
import type { PhotoMatch } from "@/features/image-search/search";

type SearchParams = Promise<{ title?: string; location?: string | string[]; metro?: string | string[]; photo?: string; match?: string; [filter: string]: string | string[] | undefined }>;

export const dynamic = "force-dynamic";

export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const params = await searchParams;
  const { term } = listingSearchContext(params);
  if (params.photo) return { title: "Şəkillə axtarış", robots: { index: false, follow: false } };
  const filters = parseFilters(params);
  const topic = selectedTopic(filters);
  const category = topic ? { title: topic[3] } : (await getListingCategoryPath(filters.categoryId)).at(-1);
  return {
    title: category ? `${category.title}${term ? ` · ${term}` : ""}` : term ? `${term} elanları` : "Elanlar",
    description: category ? `${category.title} üzrə elanlar Axtar.az-da` : term ? `${term} üzrə elanlar Axtar.az-da` : "Axtar.az elanları",
    alternates: { canonical: "/full-search" },
    robots: { index: !term, follow: true },
  };
}

function selectedTopic(filters: SearchFilters) {
  const selected = filters.attrs?.dx_topic;
  return selected?.length === 1 ? topics.find(item => item[2] === selected[0]) : undefined;
}

function categoryBackLink(path: CatalogCategory[], params: UrlParams, { priceFrom, priceTo, sellerType, sortBy }: SearchFilters): CategoryBack {
  const parent = path.at(-2);
  if (!parent) return { href: "/", label: "Ana səhifəyə qayıt" };
  const current = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined) [value].flat().forEach(item => current.append(key, item));
  }
  const query = filtersToQuery(current, { categoryId: String(parent.id), priceFrom, priceTo, sellerType, sortBy });
  return {
    href: `/full-search?${query}`,
    label: `${parent.title} kateqoriyasına qayıt`,
  };
}

function CategoryHeading({ back, category }: { back: CategoryBack; category: CatalogCategory }) {
  return <div className="listing-category-heading">
    <div className="listing-category-title">
      <Link href={back.href} aria-label={back.label} title={back.label} prefetch={false} className="listing-category-back">
        <ArrowLeft size={19} aria-hidden="true" />
      </Link>
      <h1>{category.title}</h1>
    </div>
    {category.children.length > 0 && <nav aria-label="Alt kateqoriyalar" className="listing-category-children">
      {category.children.map(child => <Link key={child.id} href={child.href ?? categoryHref(child.id)} prefetch={false}>{child.title}</Link>)}
    </nav>}
  </div>;
}

const photoPercent = (score: number) => Math.round(Math.min(1, Math.max(0, score)) * 100);
const hasFilters = (filters: SearchFilters) => Boolean(filters.categoryId || filters.priceFrom || filters.priceTo || filters.sortBy
  || filters.audioType || filters.sellerType || filters.registrationPlate || filters.mobileNumber
  || Object.keys(filters.attrs ?? {}).length || Object.keys(filters.ranges ?? {}).length);

function getResultFacets(term: string, filters: SearchFilters, ids?: string[]) {
  return isPropertyCategory(filters.categoryId) || isTransportCategory(filters.categoryId) || filters.categoryId === SERVICES_CATEGORY
    || filters.categoryId === REGISTRATION_PLATES_CATEGORY
    ? Promise.resolve([]) : getSearchFacets(term, filters, ids);
}

async function PhotoSearch({ token, term, match, locations, metros, filters, category, categoryBack }: { token: string; term: string; match: number; locations: string[]; metros: string[]; filters: SearchFilters; category?: CatalogCategory; categoryBack: CategoryBack }) {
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
  let items: PhotoMatch[] = result?.items.filter(item => photoPercent(item.score) >= match) ?? [];
  let facets: SearchFacet[] = [];
  let filterFailed = false;
  const propertyFilters = selectedPropertyFilters(filters);
  const [catalog, transportCatalog, electronicsCatalog, serviceCatalog] = await Promise.all([
    getCatalogFilters(filters.categoryId).catch(() => null),
    getTransportOptionCatalog(filters.categoryId), getElectronicsCatalog(filters.categoryId), getServiceCatalog(filters.categoryId),
  ]);
  const transportFilters = selectedTransportFilters(filters, transportCatalog);
  const electronics = electronicsInventory(filters, electronicsCatalog);
  const service = serviceInventory(filters, serviceCatalog);
  if (items.length) {
    const ids = items.map(item => item.id);
    const scores = new Map(items.map(item => [item.id, item.score]));
    const base = withoutDiscoveryFilters(withoutCatalogFilters(withoutPropertyFilters(filters, propertyFilters)));
    const upstreamFilters = withoutServiceFilters(withoutElectronicsFilters(withoutTransportFilters(base)));
    const [found, facetResult] = await Promise.allSettled([searchProducts("", ids.length, upstreamFilters, ids), getResultFacets("", filters, ids)]);
    if (found.status === "fulfilled") items = found.value.items.map(item => ({ ...item, score: scores.get(item.id) ?? 0 }));
    else if (metros.length || hasFilters(filters)) { console.error("Photo search filters failed:", found.reason); filterFailed = true; items = []; }
    if (facetResult.status === "fulfilled") facets = facetResult.value;
    else console.error("Photo search filter list failed:", facetResult.reason);
  }

  if ((locations.length || metros.length) && items.length) {
    try {
      const matchesLocation = await listingLocationMatcher(locations, metros, isDomesticPropertyCategory(filters.categoryId));
      items = items.filter(matchesLocation);
    } catch (error) {
      console.error("Photo search location filter failed:", error);
      filterFailed = true;
      items = [];
    }
  }
  const transportOptions = transportFilterOptions(filters.categoryId, items, transportCatalog);
  const electronicsOptions = electronics.options(items);
  const serviceOptions = service.options(items);
  const audioTypes = filters.categoryId === AUDIO_VIDEO_CATEGORY ? audioProductTypeOptions(items) : undefined;
  items = items.filter(item => matchesDiscovery(item, filters) && matchesPrice(item, filters));
  if (filters.sellerType) items = items.filter(item => item.sellerType === filters.sellerType);
  if (filters.audioType) items = items.filter(item => audioProductType(item.title, item.audioTypeFieldValue) === filters.audioType);
  if (propertyFilters.length) items = items.filter(item => propertyMatches(item, propertyFilters));
  if (transportFilters.length) items = items.filter(item => transportMatches(item, transportFilters, transportCatalog));
  if (electronics.hasSelected) items = items.filter(electronics.matches);
  if (service.hasSelected) items = items.filter(service.matches);
  if (hasCatalogSelection(filters)) {
    if (catalog) items = items.filter(catalogMatcher(filters, catalog));
    else { filterFailed = true; items = []; }
  }
  const plateFilter = filters.registrationPlate;
  if (plateFilter) items = items.filter(item => {
    const plate = plateFromListing(item);
    return plate && plateMatches(plate, plateFilter);
  });
  const mobileNumber = filters.mobileNumber;
  if (mobileNumber) items = items.filter(item => item.mobileNumber && mobileNumberMatches(item.mobileNumber, mobileNumber));

  return (
    <div className="page-shell-wide search-page">
      {category && <ListingCategoryScope id={category.id} title={category.title} back={categoryBack} />}
      <Suspense><ListingFilterBar catalogFields={catalog ?? []} resultCount={items.length} facets={facets} filters={filters} categoryTitle={category?.title} audioTypes={audioTypes} transportOptions={transportOptions} electronicsOptions={electronicsOptions} serviceOptions={serviceOptions} previewAvailable={false} /></Suspense>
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
  const filters = parseFilters(params);
  if (filters.categoryId === FOREIGN_PROPERTY_CATEGORY && (params.location !== undefined || params.metro !== undefined)) {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && key !== "location" && key !== "metro") {
        for (const entry of [value].flat()) query.append(key, entry);
      }
    }
    redirect(`/full-search?${query}`);
  }
  const { term, locations, metros } = listingSearchContext(params);
  // ?photo={token}: search by photo (from the camera button of the search bar), words and similarity can be added
  if (params.photo && photoTokenPattern.test(params.photo)) {
    const categoryPath = await getListingCategoryPath(filters.categoryId);
    const category = categoryPath.at(-1);
    return <PhotoSearch token={params.photo} term={term} match={parsePhotoMatch(params.match)} locations={locations} metros={metros} filters={filters} category={category} categoryBack={categoryBackLink(categoryPath, params, filters)}/>;
  }

  const [found, facetResult, breadcrumbs, catalog] = await Promise.allSettled([
    getListingResults(term, filters, locations, { metros }), getResultFacets(term, filters), getListingCategoryPath(filters.categoryId), getCatalogFilters(filters.categoryId),
  ]);
  if (found.status === "rejected") console.error("Search failed:", found.reason);
  if (facetResult.status === "rejected") console.error("Search filters failed:", facetResult.reason);
  const result = found.status === "fulfilled" ? found.value : null;
  const categoryPath = breadcrumbs.status === "fulfilled" ? breadcrumbs.value : [];
  const current = categoryPath.at(-1);
  const topic = selectedTopic(filters);
  const category = topic ? { id: current?.id ?? 0, title: topic[3], count: 0, children: [] }
    : current?.children.length ? { ...current, children: [...current.children, ...topicLinks(current.id)] } : current;
  const categoryBack = categoryBackLink(topic && category ? [...categoryPath, category] : categoryPath, params, filters);
  const facets = facetResult.status === "fulfilled" ? facetResult.value : [];
  const narrowed = Boolean(term || locations.length || metros.length || filters.priceFrom || filters.priceTo || filters.sellerType
    || filters.audioType || filters.registrationPlate || filters.mobileNumber || Object.keys(filters.attrs ?? {}).length || Object.keys(filters.ranges ?? {}).length);

  return (
    <div className="page-shell-wide search-page">
      {category && <><ListingCategoryScope id={category.id} title={category.title} back={categoryBack} /><CategoryHeading back={categoryBack} category={category} /></>}
      {filters.categoryId === REGISTRATION_PLATES_CATEGORY && <Suspense>
        <RegistrationPlateSearch applied={filters.registrationPlate} />
      </Suspense>}
      {filters.categoryId === MOBILE_NUMBERS_CATEGORY && <Suspense>
        <MobileNumberSearch applied={filters.mobileNumber} />
      </Suspense>}
      <Suspense><ListingFilterBar catalogFields={catalog.status === "fulfilled" ? catalog.value : []} resultCount={result?.count} facets={facets} filters={filters} categoryTitle={category?.title} audioTypes={result?.audioTypes} transportOptions={result?.transportOptions} electronicsOptions={result?.electronicsOptions} serviceOptions={result?.serviceOptions} previewAvailable={Boolean(result)} /></Suspense>
      {catalog.status === "rejected" && <p role="alert">Kateqoriya filtrləri yüklənmədi. Səhifəni yeniləyin.</p>}
      <div className="search-results">
        {!category && <h1 className="sr-only">{term ? `${term} elanları` : "Elanlar"}</h1>}
        {/* Banners of the panel placement "list_feed" after every N ads */}
        <ListingsWithBanners items={result?.items ?? []} placement="list_feed" />
        {!result && <p className="empty-state" role="alert">Axtarış hazırda işləmir, bir az sonra yenidən cəhd edin</p>}
        {result && !result.items.length && <p className="empty-state">
          {narrowed ? "Bu filtrlərə uyğun elan tapılmadı." : category ? "Bu kateqoriyada hələ elan yoxdur." : "Elan tapılmadı"}
        </p>}
      </div>
    </div>
  );
}
