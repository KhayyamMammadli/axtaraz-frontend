import { searchSubscriptionsEnabled } from "@/features/plus/availability";
import { nearWord } from "@/features/search/search-spelling";
import { publicInventory } from "@/features/search/public-search";
import { resolvePostLinks } from "@/features/posts/related-listings";
import { universalMatches } from "@/features/search/public-entries";
import { firstGroup, isGlobalQuery } from "@/features/search/universal-search";
import { UniversalResults } from "@/features/search/universal-results";
import { categoryPreview } from "@/features/search/category-preview";
import { DiscoveryTracker } from "@/features/home/discovery-tracker";
import { numberMask, filterSummary } from "@/features/search/result-summary";
import { RelaxSearch, RetrySearch } from "@/features/search/search-feedback";
import { applicableFacets, recoveryOptions } from "@/features/search/search-recovery";
import { descriptionHit, listingQuery, searchWords } from "@/features/search/search-relevance";
import type { Metadata } from "next";
import { getSearchFacets, searchProducts, type SearchFacet, type SearchFilters } from "@/features/search/api";
import { filtersToQuery, parseFilters, type UrlParams } from "@/features/search/filter-url";
import { withFieldLines } from "@/features/listings/form-attributes";
import { hasDiscoveryFilters, matchesDiscovery, withoutDiscoveryFilters } from "@/features/search/discovery-filters";
import { topics, topicLinks } from "@/features/search/discovery-topics";
import { catalogMatcher, hasCatalogSelection, withoutCatalogFilters } from "@/features/search/catalog-filters";
import { browserSearchable, getCatalogFilters, getElectronicsCatalog, getListingResults, getServiceCatalog, listingLocationMatcher, listingSearchContext, matchesPrice, searchContinuation } from "@/features/search/listing-results";
import { localSamplesEnabled } from "@/features/search/sample-access";
import { BrowserSearchResults } from "@/features/search/browser-results";
import { getPublicPlaces } from "@/features/listings/places-api";
import { electronicsInventory, withoutElectronicsFilters } from "@/features/search/electronics-filters";
import { SERVICES_CATEGORY, serviceInventory, withoutServiceFilters } from "@/features/search/service-filters";
import { propertyMatches, selectedPropertyFilters, withoutPropertyFilters } from "@/features/search/property-filter-values";
import { FOREIGN_PROPERTY_CATEGORY, isDomesticPropertyCategory, isPropertyCategory } from "@/features/search/property-filter-fields";
import { getTransportOptionCatalog } from "@/features/search/transport-filter-catalog";
import { isTransportCategory } from "@/features/search/transport-filter-fields";
import { selectedTransportFilters, transportFilterOptions, transportMatches, withoutTransportFilters } from "@/features/search/transport-filter-values";
import { AUDIO_VIDEO_CATEGORY, matchesAudioType, audioProductTypeOptions } from "@/features/search/audio-product-types";
import { categoryPageHref, getListingCatalog } from "@/features/listings/catalog-api";
import { isCategoryRoute } from "@/features/categories/category-route";
import { categoryHeadingPath } from "@/features/listings/category-heading-path";
import { categoryChildren, categoryHref, searchCategory, type CatalogCategory } from "@/features/listings/catalog-tree";
import { ListingCategoryScope, type CategoryBack } from "@/features/listings/category-scope";
import { Suspense } from "react";
import { subcategoryHref } from "@/features/listings/listing-filter-url";
import { ListingFilterBar } from "@/features/listings/search-filters";
import { RegistrationPlateSearch } from "@/features/listings/registration-plate-search";
import { plateFromListing, plateMatches, REGISTRATION_PLATES_CATEGORY } from "@/features/listings/registration-plates";
import { MobileNumberSearch } from "@/features/listings/mobile-number-search";
import { MOBILE_NUMBERS_CATEGORY, mobileNumberMatches, validMobileNumber } from "@/features/listings/mobile-numbers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ImageOff, X } from "lucide-react";
import { getPhotoSearch, parsePhotoMatch, photoTokenPattern, type PhotoSearchResult } from "@/features/image-search/photo-search-api";
import { ImageSearch } from "@/features/image-search/image-search";
import feedback from "@/features/search/search-feedback.module.css";
import { photoContext, retryPhotoCriterion } from "@/features/image-search/photo-options";
import { PhotoSearchResults } from "@/features/image-search/photo-search-results";
import type { PhotoMatch } from "@/features/image-search/search";

type SearchParams = Promise<{ title?: string; location?: string | string[]; metro?: string | string[]; photo?: string; match?: string; [filter: string]: string | string[] | undefined }>;

export const dynamic = "force-dynamic";

const getHeadingPath = categoryHeadingPath(getListingCatalog);

export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const params = await searchParams;
  const { term } = listingSearchContext(params);
  if (params.photo) return { title: "Şəkillə axtarış", robots: { index: false, follow: false } };
  const filters = parseFilters(params);
  const topic = selectedTopic(filters);
  const category = topic ? { title: topic[3] } : searchCategory(await getHeadingPath(filters.categoryId));
  return {
    title: category ? `${category.title}${term ? ` · ${term}` : ""}` : term ? `${term} üzrə nəticələr` : "Elanlar",
    description: category ? `${category.title} üzrə elanlar Axtar.az-da` : term ? `${term} üzrə axtarış nəticələri Axtar.az-da` : "Axtar.az elanları",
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
  current.delete("page");
  const query = filtersToQuery(current, { categoryId: String(parent.id), priceFrom, priceTo, sellerType, sortBy });
  return {
    href: `/full-search?${query}`,
    label: `${parent.title} kateqoriyasına qayıt`,
  };
}

function categoryNavigation(back: CategoryBack, category: CatalogCategory, current: URLSearchParams) {
  const heading = <>
    <Link href={back.href} aria-label={back.label} title={back.label} prefetch={false} className="listing-category-back">
      <ArrowLeft size={19} aria-hidden="true" />
    </Link>
    <h1>{category.title}</h1>
  </>;
  const items = categoryChildren(category.children).map(({ id, title, iconId, photoKey, image, href }) => ({
    id, title, iconId, photoKey, image, href: subcategoryHref(href ?? categoryHref(id), current),
  }));
  return { parentId: category.id, heading, items };
}

const photoPercent = (score: number) => Math.round(Math.min(1, Math.max(0, score)) * 100);
const hasFilters = (filters: SearchFilters) => Boolean(filters.adTypes?.length || filters.categoryId || filters.priceFrom || filters.priceTo || filters.sortBy
  || filters.audioType || filters.sellerType || filters.registrationPlate || filters.mobileNumber
  || Object.keys(filters.attrs ?? {}).length || Object.keys(filters.ranges ?? {}).length);

function getResultFacets(term: string, filters: SearchFilters, ids?: string[]) {
  return isPropertyCategory(filters.categoryId) || isTransportCategory(filters.categoryId) || filters.categoryId === SERVICES_CATEGORY
    || filters.categoryId === REGISTRATION_PLATES_CATEGORY
    ? Promise.resolve([]) : getSearchFacets(term, filters, ids);
}

async function FacetWarning({ request }: { request: Promise<SearchFacet[] | null> }) {
  return (await request) === null ? <RetrySearch filtersOnly /> : null;
}

async function PhotoSearch({ token, term, context, match, locations, metros, filters, category, categoryBack }: { token: string; term: string; context: string; match: number; locations: string[]; metros: string[]; filters: SearchFilters; category?: CatalogCategory; categoryBack: CategoryBack }) {
  let result: PhotoSearchResult | null = null;
  let failed = false;
  try {
    result = await getPhotoSearch(token, term);
  } catch (error) {
    console.error("Photo search failed:", error);
    failed = true;
  }

  // The similar ads (score >= match, most similar first) go through the same filters as the word search:
  // api.axtar.az keeps only these ids, filters / sorts them and gives the dynamic filters of them
  let items: PhotoMatch[] = result?.items.filter(item => photoPercent(item.score) >= match) ?? [];
  const originalCount = items.length;
  // The filters read the form answers as a part of the description, the cards get the ads as they are
  let shown = new Map<string, PhotoMatch>();
  const withoutPhoto = context ? "/full-search?" + context : "/full-search";
  let facets: SearchFacet[] = [];
  let filterFailed = false;
  let facetsFailed = false;
  const propertyFilters = selectedPropertyFilters(filters);
  const [catalog, transportCatalog, electronicsCatalog, serviceCatalog] = await Promise.all([
    retryPhotoCriterion(() => getCatalogFilters(filters.categoryId)).catch(() => null),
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
    const [found, facetResult] = await Promise.allSettled([
      retryPhotoCriterion(() => searchProducts("", ids.length, upstreamFilters, ids)),
      retryPhotoCriterion(() => getResultFacets("", filters, ids)),
    ]);
    if (found.status === "fulfilled") {
      items = found.value.items.map(item => ({ ...item, score: scores.get(item.id) ?? 0 }));
      shown = new Map(items.map(item => [item.id, item]));
      items = items.map(withFieldLines);
    }
    else if (metros.length || hasFilters(filters)) { console.error("Photo search filters failed:", found.reason); filterFailed = true; items = []; }
    if (facetResult.status === "fulfilled") facets = facetResult.value;
    else { facetsFailed = true; console.error("Photo search filter list failed:", facetResult.reason); }
  }

  if ((locations.length || metros.length) && items.length) {
    try {
      const matchesLocation = await retryPhotoCriterion(() => listingLocationMatcher(locations, metros, isDomesticPropertyCategory(filters.categoryId)));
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
  items = items.filter(item => matchesDiscovery(item, filters, hasDiscoveryFilters(filters) ? electronics.discovery(item) : undefined) && matchesPrice(item, filters));
  if (filters.adTypes?.length) items = items.filter(item => item.adType && filters.adTypes?.includes(item.adType));
  if (filters.sellerType) items = items.filter(item => item.sellerType === filters.sellerType);
  if (filters.audioType) items = items.filter(item => matchesAudioType(item, filters.audioType));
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
  items = items.map(item => shown.get(item.id) ?? item);

  return (
    <div className="page-shell-wide search-page">
      {category && <ListingCategoryScope id={category.id} title={category.title} back={categoryBack} />}
      <Suspense><ListingFilterBar catalogFields={catalog ?? []} resultCount={items.length} facets={facets} filters={filters} categoryTitle={category?.title} audioTypes={audioTypes} transportOptions={transportOptions} electronicsOptions={electronicsOptions} serviceOptions={serviceOptions} previewAvailable={false} /></Suspense>
      <div className="search-results">
        <h1 className="sr-only">Şəkillə axtarış{term ? `: ${term}` : ""}</h1>
        {(filterFailed || facetsFailed) && <RetrySearch filtersOnly />}
        {result ? !filterFailed && <PhotoSearchResults asOf={Date.now()} originalCount={originalCount} withoutPhoto={withoutPhoto} token={token} keyword={term} match={match} items={items}/>
          : <div className="empty-state" role="alert" style={{ display: "grid", justifyItems: "center", gap: 10, padding: "48px 16px", textAlign: "center" }}>
            <ImageOff size={34} aria-hidden="true"/>
            <strong>{failed ? "Şəkillə axtarış hazırda işləmir. Bir az sonra yenidən cəhd edin."
              : token === "invalid" ? "Şəkillə axtarış keçidi yanlışdır."
              : "Şəkillə axtarışın 24 saatlıq müddəti bitib."}</strong>
            {failed ? <RetrySearch /> : <ImageSearch categoryTitle={category?.title} searchFilters={context} triggerLabel="Şəkli yenidən yüklə" />}
            <Link prefetch={false} href={withoutPhoto}>Şəkilsiz axtar</Link>
          </div>}
      </div>
    </div>
  );
}

function SearchContext({ filters, current, term, titles }: {
  filters: SearchFilters; current: URLSearchParams; term: string; titles: string[];
}) {
  const { type, text } = listingQuery(term);
  const intent = filters.attrs?.property_intent ?? filters.attrs?.transport_intent ?? filters.adTypes ?? (type ? [type] : []);
  const names: Record<string, string> = { offer: "Təklif edilir", wanted: "Axtarılır", lost: "İtkin" };
  const next = new URLSearchParams(current);
  next.delete("page");
  const automatic = type && !filters.adTypes?.length && !filters.attrs?.property_intent?.length && !filters.attrs?.transport_intent?.length;
  if (text) next.set("title", text);
  else next.delete("title");
  const all = photoContext(current, true);
  const original = current.get("original_title");
  const words = searchWords(text);
  const corrected = words.length === 1 && !type && !original && !titles.some(title => searchWords(title).includes(words[0]))
    ? titles.flatMap(title => searchWords(title)).find(word => nearWord(words[0], word)) : undefined;
  const suggestion = new URLSearchParams(current);
  if (original) { suggestion.set("title", original); suggestion.delete("original_title"); }
  if (corrected) { suggestion.set("title", corrected); suggestion.set("original_title", text); }
  const mask = numberMask(filters);
  const summary = filterSummary(filters);
  if (!summary && !mask && !intent.length && !(filters.categoryId && term) && !original && !corrected) return null;
  return <nav className={feedback.context} aria-label="Axtarış şərtləri">
    {mask && <span className={feedback.pattern}>{mask.split("").map((char, index) => char === "–" ? <i key={index}>–</i> : char)}</span>}
    {summary && <span>{summary}</span>}
    {automatic ? <Link href={"/full-search?" + next} aria-label={names[type] + " seçimini sil"} prefetch={false}>
      {names[type]} <X size={14} aria-hidden="true"/>
    </Link> : intent.length && !(summary && filters.attrs?.property_intent) ? <span>{intent.map(value => names[value]).filter(Boolean).join(" və ya ")}</span> : null}
    {filters.categoryId && term && <Link href={"/full-search?" + all} prefetch={false}>Bütün kateqoriyalarda axtar</Link>}
    {(corrected || original) && <Link href={"/full-search?" + suggestion} prefetch={false}>
      {original ? "Əvvəlki yazılışa qayıt" : "Bunu nəzərdə tutursunuz? " + corrected}
    </Link>}
  </nav>;
}

export default async function SearchPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  // A category without typed words / photo lives at /category/{slug}: ?category={id} (old links, the filter bar) goes there
  const categoryPage = isCategoryRoute(params) ? null : await categoryPageHref(params);
  if (categoryPage) redirect(categoryPage);
  const searchParamsString = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined) for (const entry of [value].flat()) searchParamsString.append(key, entry);
  }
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
  if (params.photo) {
    const categoryPath = await getHeadingPath(filters.categoryId);
    const category = searchCategory(categoryPath);
    return <PhotoSearch context={photoContext(searchParamsString).toString()} token={photoTokenPattern.test(params.photo) ? params.photo : "invalid"} term={term} match={parsePhotoMatch(params.match)} locations={locations} metros={metros} filters={filters} category={category} categoryBack={categoryBackLink(categoryPath, params, filters)}/>;
  }

  // Text matches can be shown before the search index returns its optional facets.
  // Scoped forms still need their native fields before controls can be reconciled.
  const { page, scope } = searchContinuation(searchParamsString);
  searchParamsString.delete("page");
  const matches = isGlobalQuery(term, searchParamsString) ? universalMatches(term) : undefined;
  const query = listingQuery(term).text;
  // Typed words: the browser loads the ads and filters from api.axtar.az itself (visible XHR), the server only
  // renders the frame. Filters api.axtar.az does not know yet still go through getListingResults below.
  // Only the server can merge the development catalog with real listings, including on subsequent queries.
  if (!localSamplesEnabled() && browserSearchable(term, filters, locations, metros)) {
    const [breadcrumbs, catalog, cityRows] = await Promise.allSettled([
      getHeadingPath(filters.categoryId), getCatalogFilters(filters.categoryId), getPublicPlaces("cities", 3000),
    ]);
    const categoryPath = breadcrumbs.status === "fulfilled" ? breadcrumbs.value : [];
    const current = searchCategory(categoryPath);
    const category = current?.children.length ? { ...current, children: [...current.children, ...topicLinks(current.id)] } : current;
    const categoryBack = categoryBackLink(categoryPath, params, filters);
    const catalogFields = catalog.status === "fulfilled" ? catalog.value : [];
    const cities = Object.fromEntries((cityRows.status === "fulfilled" ? cityRows.value : []).map(({ id, title }) => [id, title.trim()]));
    const narrowed = Boolean(filters.adTypes?.length || filters.priceFrom || filters.priceTo || Object.keys(filters.attrs ?? {}).length || Object.keys(filters.ranges ?? {}).length);
    const tools = <SearchContext term={term} current={searchParamsString} filters={filters} titles={[]} />;
    const listings = <BrowserSearchResults key={scope} term={term} filters={filters} scope={scope} cities={cities}
      filterBar={{
        navigation: category && categoryNavigation(categoryBack, category, searchParamsString),
        linkedTopicKeys: category?.children.flatMap(child => child.topicKey ? [child.topicKey] : []),
        catalogFields, categoryTitle: category?.title,
      }}
      tools={category && tools}
      heading={!category && !matches && <h1 className="sr-only">{`${term} elanları`}</h1>}
      emptyMessage={narrowed ? "Bu filtrlərə uyğun elan tapılmadı." : "Elan tapılmadı"}
      recovery={recoveryOptions(searchParamsString, catalogFields)} />;
    return (
      <div className="page-shell-wide search-page">
        {category && <ListingCategoryScope id={category.id} title={category.title} back={categoryBack} />}
        {!category && tools}
        {matches && <h1 className="sr-only">“{term}” üzrə nəticələr</h1>}
        {matches ? <Suspense fallback={listings}>
          <CombinedSearch term={term} matches={matches}>{listings}</CombinedSearch>
        </Suspense> : listings}
      </div>
    );
  }
  const facetRequest = getResultFacets(query, filters).catch(error => {
    console.error("Search filters failed:", error);
    return null;
  });
  const [found, breadcrumbs, catalog] = await Promise.allSettled([
    getListingResults(term, filters, locations, { metros, page, highlights: true }), getHeadingPath(filters.categoryId), getCatalogFilters(filters.categoryId),
  ]);
  if (found.status === "rejected") console.error("Search failed:", found.reason);
  const result = found.status === "fulfilled" ? found.value : null;
  const categoryPath = breadcrumbs.status === "fulfilled" ? breadcrumbs.value : [];
  const current = searchCategory(categoryPath);
  const topic = selectedTopic(filters);
  const category = topic ? { id: current?.id ?? 0, title: topic[3], count: 0, children: [] }
    : current?.children.length ? { ...current, children: [...current.children, ...topicLinks(current.id)] } : current;
  const linkedTopicKeys = category?.children.flatMap(child => child.topicKey ? [child.topicKey] : []);
  const categoryBack = categoryBackLink(topic && category ? [...categoryPath, category] : categoryPath, params, filters);
  const facets = term && !filters.categoryId
    ? facetRequest.then(fields => applicableFacets(fields ?? [], result?.items ?? [], filters))
    : (await facetRequest) ?? [];
  const items = result?.items.map(item => query ? { ...item, searchExcerpt: descriptionHit(item, query) } : item) ?? [];
  const previewParams = new URLSearchParams(filtersToQuery(new URLSearchParams(), filters));
  if (term) previewParams.set("title", term);
  locations.forEach(value => previewParams.append("location", value));
  metros.forEach(value => previewParams.append("metro", value));
  const preview = category && result ? categoryPreview(category.id, items, previewParams, result.count) : undefined;
  const narrowed = Boolean(filters.adTypes?.length || term || locations.length || metros.length || filters.priceFrom || filters.priceTo || filters.sellerType
    || filters.audioType || filters.registrationPlate || filters.mobileNumber || Object.keys(filters.attrs ?? {}).length || Object.keys(filters.ranges ?? {}).length);

  const emptyMessage = filters.mobileNumber && validMobileNumber(filters.mobileNumber)
    ? "Bu nömrəyə uyğun elan tapılmadı."
    : narrowed ? "Bu filtrlərə uyğun elan tapılmadı." : category ? "Bu kateqoriyada hələ elan yoxdur." : "Elan tapılmadı";

  const catalogFields = catalog.status === "fulfilled" ? catalog.value : [];
  const searchTools = <>
      <SearchContext term={term} current={searchParamsString} filters={filters} titles={items.map(item => item.title)} />
      {filters.categoryId === REGISTRATION_PLATES_CATEGORY && <Suspense>
        <RegistrationPlateSearch applied={filters.registrationPlate} />
      </Suspense>}
      {filters.categoryId === MOBILE_NUMBERS_CATEGORY && <Suspense>
        <MobileNumberSearch applied={filters.mobileNumber} />
      </Suspense>}
  </>;
  const subscription = searchSubscriptionsEnabled && result && (!filters.categoryId || category) ? {
    href: "/full-search?" + previewParams,
    hits: items.map(({ id, slug, title }) => ({ id, slug, title })),
    partial: result.count > items.length,
  } : undefined;
  const listings = <>
      <Suspense>
        <ListingFilterBar navigation={category && categoryNavigation(categoryBack, category, searchParamsString)}
          results={result && items.length ? { scope, items, total: result.count, nextPage: result.nextPage,
            asOf: Date.now(), moreHighlights: result.moreHighlights } : undefined}
          subscription={subscription}
          linkedTopicKeys={linkedTopicKeys} catalogFields={catalogFields} resultCount={result?.count}
          facets={facets} filters={filters} categoryTitle={category?.title} audioTypes={result?.audioTypes}
          transportOptions={result?.transportOptions} electronicsOptions={result?.electronicsOptions}
          serviceOptions={result?.serviceOptions} previewAvailable={Boolean(result)}>
          {category && searchTools}
        </ListingFilterBar>
      </Suspense>
      {result && (catalog.status === "rejected" ? <RetrySearch filtersOnly />
        : <Suspense><FacetWarning request={facetRequest} /></Suspense>)}
      {(!result || !items.length) && <div className="search-results">
        {!result && <RetrySearch />}
        {result && !items.length && <div className="empty-state" role="status">
          {emptyMessage}
          <RelaxSearch key={searchParamsString.toString()} options={recoveryOptions(searchParamsString, catalogFields)} />
        </div>}
      </div>}
  </>;

  return (
    <div className="page-shell-wide search-page">
      {category && <ListingCategoryScope id={category.id} title={category.title} back={categoryBack} preview={preview} />}
      {!category && searchTools}
      {result && filters.categoryId && <DiscoveryTracker category={filters.categoryId} />}
      {!category && !matches && <h1 className="sr-only">{term ? `${term} elanları` : "Elanlar"}</h1>}
      {matches && <h1 className="sr-only">“{term}” üzrə nəticələr</h1>}
      {matches ? <Suspense fallback={listings}>
        <CombinedSearch term={term} matches={matches} count={result?.count}>{listings}</CombinedSearch>
      </Suspense> : listings}
    </div>
  );
}


async function CombinedSearch({ term, matches, count, children }: {
  term: string;
  matches: ReturnType<typeof universalMatches>;
  count?: number;
  children: React.ReactNode;
}) {
  const { businesses, posts } = await matches;
  const first = firstGroup(term, businesses?.[0]?.score, posts?.[0]?.score, Boolean(count));
  const articles = posts?.map(hit => hit.item) ?? null;
  const cards = articles?.some(post => post.related_products?.length)
    ? resolvePostLinks(articles, await publicInventory()) : articles;
  return <UniversalResults key={term} term={term} listingCount={count} first={first}
    businesses={businesses?.map(hit => hit.item) ?? null}
    posts={cards}>
    {children}
  </UniversalResults>;
}
