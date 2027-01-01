import { verifiedDiscount, type DiscountEvidence } from "./discount";
import { savedVideoPosition } from "@/features/uploads/media-order";
import { brandingDeadline, type BrandingTerm } from "./listing-services";
import { responseTime } from "@/features/ownerships/business-contact";
import { callSchedule } from "./listing-editor-fields";
import { listingAccess } from "./listing-recovery";
import { publicContact } from "./listing-contact";
import { readServiceSlots } from "@/features/search/service-slots";
import { serviceWindows } from "./listing-services";
import { activeSellerCount, inactiveNotice, listingPriceAmount, publishedFacts, salaryAmount, salaryFields, salaryPeriod, rewardFields, type ExtraFacts } from "./listing-facts";
import { lostRewardLabel } from "./listing-submission";
import { relatedListings } from "./related-listings";
import { cache } from "react";
import { normalizeCatalogTitle } from "./catalog-title";
import { propertyRecord, type PropertyFields } from "@/features/search/property-record";
import { isJobCategory } from "@/features/search/price-range";
import { usesCatalogForm } from "@/features/search/catalog-scope";
import { publicInventory } from "@/features/search/public-search";
import { memberSince, matchingPriceRow, previousPrice, productFacts } from "./product-detail-facts";
import { belongsToIndividual } from "./seller-inventory";
import { productSpecs } from "./product-detail-specs";
import { AXTAR_API_BASE_URL } from "@/features/axtar-api";
import { AUDIO_PRODUCT_TYPE_FIELD } from "@/features/search/audio-product-types";
import { getPropertyFilterFields, isDomesticPropertyCategory } from "@/features/search/property-filter-fields";
import { propertyLocationFields, propertyRegion } from "@/features/search/property-geography";
import { getTransportFilterFields } from "@/features/search/transport-filter-fields";
import { getElectronicsFilterFields } from "@/features/search/electronics-filters";
import { getServiceFilterFields } from "@/features/search/service-filters";
import { isFeaturedBusiness } from "@/features/ownerships/featured-business";
import { getOwnershipById } from "@/features/ownerships/public-ownership";
import { listings as fallbackListings, type Listing, type ListingVideo, type Offer, type OfferType } from "./data";
import { parseAdType } from "./ad-types";
import { getPublicPlaces } from "./places-api";
import { plateFromListing, REGISTRATION_PLATES_CATEGORY } from "./registration-plates";
import { mobileNumberFromListing, MOBILE_NUMBER_FIELD, MOBILE_NUMBERS_CATEGORY } from "./mobile-numbers";

export type ListingProduct = PropertyFields & ExtraFacts & DiscountEvidence & {
  active_services?: unknown;
  service_slots?: unknown;
  reward_enabled?: boolean | null;
  reward_amount?: number | string | null;
  id: number;
  id_slug: string;
  title: string;
  description?: string;
  address?: string | null;
  price: number | string;
  image: string;
  images?: string[];
  city_id?: number | string | null;
  category_id?: number | string | null;
  subway_id?: number | string | null;
  category?: { id?: number | string; title?: string } | null;
  level?: string;
  ad_type?: string;
  status?: string;
  started_at?: string;
  ownership_id?: number | string | null;
  fields?: { field_id: number; value: string | number }[];
  params?: PropertyFields & ExtraFacts & { reward_enabled?: boolean | null; reward_amount?: number | string | null; service_slots?: unknown; fields?: ListingProduct["fields"]; address?: string | null };
  ownership?: { id: number; title?: string | null; package?: BrandingTerm | null } | null;
  video?: { poster_url?: string | null; preview_url?: string | null; url?: string | null; autoplay?: boolean; position?: number } | null;
};

/** Only a separate preview may play on cards. A full video always needs a click. */
export function toVideo(video: ListingProduct["video"]): ListingVideo | undefined {
  if (!video) return undefined;
  const mediaUrl = (value?: string | null) => typeof value === "string" && /^https?:\/\//.test(value) ? value : "";
  const previewUrl = mediaUrl(video.preview_url);
  const url = mediaUrl(video.url);
  if (!previewUrl && !url) return undefined;
  const position = savedVideoPosition(video);
  return {
    posterUrl: typeof video.poster_url === "string" ? video.poster_url : "",
    previewUrl, ...(url ? { url } : {}),
    position, autoplay: position === 0 && Boolean(previewUrl && previewUrl !== url),
  };
}

type ProductsResponse = {
  data?: ListingProduct[];
  meta?: {
    total?: number;
    per_page?: number;
    current_page?: number;
    last_page?: number;
  };
  success?: boolean;
};

const PRODUCTS_API_URL = `${AXTAR_API_BASE_URL}products`;

function formatPrice(value: number | string) {
  if (typeof value === "string" && !value.trim()) return "";
  const amount = Number(value);
  if (!Number.isFinite(amount)) return String(value);
  return `${new Intl.NumberFormat("az-AZ", { maximumFractionDigits: 2 }).format(amount)} ₼`;
}

function discountFields(row: DiscountEvidence, price: unknown, category: string, type: string) {
  const deal = verifiedDiscount(row, price, category, type);
  if (!deal) return {};
  const { reference, saved, ...datesAndRate } = deal;
  return { ...datesAndRate, oldPrice: formatPrice(reference), savings: formatPrice(saved) };
}

function formatAge(value?: string) {
  if (!value) return "";
  const timestamp = new Date(value).getTime();
  if (!Number.isFinite(timestamp)) return "";

  const days = Math.max(0, Math.floor((Date.now() - timestamp) / 86_400_000));
  if (days === 0) return "Bu gün";
  if (days === 1) return "Dünən";
  if (days < 7) return `${days} gün əvvəl`;
  if (days < 30) return `${Math.floor(days / 7)} həftə əvvəl`;
  if (days < 365) return `${Math.floor(days / 30)} ay əvvəl`;
  return `${Math.floor(days / 365)} il əvvəl`;
}

function toListing(product: ListingProduct, location: string, searchCategoryId?: string): Listing {
  const category = product.category_id ?? product.category?.id ?? searchCategoryId;
  const categoryId = category == null ? undefined : String(category);
  const adType = parseAdType(product.ad_type);
  const subwayId = Number(product.subway_id);
  const propertyFields = getPropertyFilterFields(categoryId);
  const electronics = getElectronicsFilterFields(categoryId);
  // Electronic forms also publish category-specific attributes with dynamic
  // IDs. Their active form schema determines which values a filter may read.
  const catalogForm = usesCatalogForm(categoryId) || electronics.length > 0;
  const filterIds = new Set([
    ...[...propertyFields, ...getTransportFilterFields(categoryId)].map(field => field.id),
    ...(propertyFields.length ? propertyLocationFields : []),
    ...electronics.map(field => field.native),
    ...getServiceFilterFields(categoryId).map(field => field.native),
  ]);
  if (categoryId === MOBILE_NUMBERS_CATEGORY) filterIds.add(MOBILE_NUMBER_FIELD);
  const fieldValues: Record<number, string | number> = {};
  let audioTypeFieldValue: string | number | undefined;
  for (const fields of [product.params?.fields, product.fields]) {
    if (!Array.isArray(fields)) continue;
    for (const field of fields) {
      const id = Number(field?.field_id);
      const value = typeof field?.value === "boolean" ? Number(field.value) : field?.value;
      if (typeof value !== "number" && typeof value !== "string") continue;
      if (id === AUDIO_PRODUCT_TYPE_FIELD) audioTypeFieldValue = value;
      if (filterIds.has(id) || (catalogForm && Number.isSafeInteger(id) && id > 0)) fieldValues[id] = value;
    }
  }
  const salary = salaryFields(product);
  const reward = rewardFields(product);
  const listing: Listing = {
    id: String(product.id),
    slug: product.id_slug,
    title: product.title,
    price: adType === "lost" ? lostRewardLabel(reward.enabled, reward.amount) : salaryAmount(categoryId ?? "", salary, product.price == null ? "" : formatPrice(product.price)),
    priceAmount: listingPriceAmount(product, categoryId),
    rewardEnabled: reward.enabled,
    serviceSlots: readServiceSlots(product.service_slots === undefined ? product.params?.service_slots : product.service_slots),
    salaryPeriod: salaryPeriod(salary.salary_period),
    audioTypeFieldValue,
    ...(Object.keys(fieldValues).length ? { formFieldValues: fieldValues } : {}),
    ...(!product.status || product.status === "active" ? discountFields(product, product.price, categoryId ?? "", adType) : {}),
    location,
    subwayId: Number.isSafeInteger(subwayId) && subwayId > 0 ? subwayId : undefined,
    publishedAt: product.started_at, age: formatAge(product.started_at),
    image: product.image || product.images?.[0] || "",
    images: Array.isArray(product.images) ? product.images.filter((image) => typeof image === "string" && image) : undefined,
    level: product.level || "simple",
    services: serviceWindows(product.active_services),
    adType,
    video: toVideo(product.video),
    description: product.description,
    categoryId,
    category: product.category?.title && normalizeCatalogTitle(product.category.title),
    ...(propertyFields.length ? { property: propertyRecord(product) } : {}),
    ...(propertyFields.length && typeof (product.address ?? product.params?.address) === "string"
      ? { address: product.address ?? product.params?.address ?? undefined } : {}),
    ...(categoryId === REGISTRATION_PLATES_CATEGORY ? { registrationPlate: plateFromListing(product) } : {}),
    ...(categoryId === MOBILE_NUMBERS_CATEGORY ? { mobileNumber: mobileNumberFromListing(product.title, fieldValues[MOBILE_NUMBER_FIELD]) } : {}),
  };
  // Use the same region as the property filter on every listing card.
  if (isDomesticPropertyCategory(categoryId)) listing.location = propertyRegion(listing);
  return listing;
}

function listingBusinessId(product: ListingProduct) {
  const id = Number(product.ownership?.id ?? product.ownership_id);
  return Number.isSafeInteger(id) && id > 0 ? id : undefined;
}

async function getListingBusinessDetails(ids: number[]) {
  const details = new Map<number, { name: string; featured: boolean; brandUntil?: number }>();
  const deadline = AbortSignal.timeout(3500);
  for (let start = 0; start < ids.length && !deadline.aborted; start += 8) {
    await Promise.all(ids.slice(start, start + 8).map(async id => {
      const business = await getOwnershipById(String(id), deadline).catch(() => null);
      if (business) details.set(id, { name: business.title.trim(), featured: isFeaturedBusiness(business), brandUntil: brandingDeadline(business.package) });
    }));
  }
  return details;
}

/** Listing batches carry city IDs without names. Resolve them all from one cached lookup. */
export async function toListings(products: ListingProduct[], { categoryId, countOnly }: { categoryId?: string; countOnly?: boolean } = {}): Promise<Listing[]> {
  const cityIds = products.map(({ city_id }) => (typeof city_id === "string" && /^\d+$/.test(city_id) ? Number(city_id) : city_id));
  const needsCities = cityIds.some(id => typeof id === "number" && Number.isSafeInteger(id) && id > 0);
  const businessIds = products.map(listingBusinessId);
  const uniqueBusinessIds = [...new Set(businessIds.filter(id => id !== undefined))];
  const [cities, businesses] = await Promise.all([
    needsCities ? getPublicPlaces("cities", 3000).catch(() => [{ id: 1, title: "Bakı" }]) : [],
    !countOnly && uniqueBusinessIds.length ? getListingBusinessDetails(uniqueBusinessIds) : undefined,
  ]);
  const titles = new Map(cities.map(({ id, title }) => [id, title.trim()]));
  return products.map((product, index) => {
    const cityId = cityIds[index];
    const listing = toListing(product, typeof cityId === "number" ? titles.get(cityId) ?? "" : "", categoryId);
    const id = businessIds[index];
    if (id !== undefined) {
      const business = businesses?.get(id);
      const name = business?.name || product.ownership?.title?.trim();
      const brandUntil = business?.brandUntil ?? brandingDeadline(product.ownership?.package);
      if (name) listing.business = { id, name, featured: business?.featured, ...(brandUntil !== undefined && { brandUntil }) };
      listing.sellerType = "business";
    } else if (product.ownership_id === null || (product.ownership_id === undefined && product.ownership === null)) {
      listing.sellerType = "individual";
    }
    return listing;
  });
}

/** `offers` of the product API (vip / premium / urgent rows of item_types), sorted by days */
function toOffers(value: unknown): Partial<Record<OfferType, Offer[]>> {
  const offers: Partial<Record<OfferType, Offer[]>> = {};
  if (!value || typeof value !== "object") return offers;
  for (const type of ["vip", "premium", "urgent"] as OfferType[]) {
    const rows = (value as Record<string, unknown>)[type];
    if (!Array.isArray(rows)) continue;
    const list = rows
      .map((row: { id?: unknown; day?: unknown; azn?: unknown; price?: unknown }) => ({ id: Number(row?.id), day: Number(row?.day), azn: row?.azn != null ? Number(row.azn) : Number(row?.price) / 100 }))
      .filter(offer => Number.isInteger(offer.id) && Number.isInteger(offer.day) && offer.day > 0 && Number.isFinite(offer.azn) && offer.azn >= 0)
      .sort((a, b) => a.day - b.day);
    if (list.length) offers[type] = list;
  }
  return offers;
}

/** `token` (the signed customer) is sent only to let the owner open an ad that is not active; those answers are never cached */
async function loadProductBySlug(slug: string, token?: string, sellerId?: number): Promise<{ listing: Listing; related: Listing[]; active: boolean; access: ReturnType<typeof listingAccess> } | null> {
  if (!slug || slug === "." || slug === ".." || slug.length > 300 || /[\s/\\?#]/.test(slug)) return null;
  const response = await fetch(`${PRODUCTS_API_URL}/${encodeURIComponent(slug)}`, token
    ? { headers: { Accept: "application/json", Authorization: `Bearer ${token}` }, cache: "no-store", signal: AbortSignal.timeout(12000) }
    : { headers: { Accept: "application/json" }, next: { revalidate: 60 }, signal: AbortSignal.timeout(sellerId ? 3000 : 12000) });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error("Elan məlumatları yüklənmədi.");
  const payload = await response.json();
  if (payload.success === false) return null;
  if (sellerId !== undefined && !belongsToIndividual(payload, sellerId)) return null;
  const params = payload.params;
  if (!Number.isInteger(payload.id) || payload.id_slug !== slug || !params || typeof params.title !== "string" || (params.price != null && !["string", "number"].includes(typeof params.price))) throw new Error("Elan API cavabı düzgün deyil.");
  const images: string[] = (Array.isArray(params.images_full) && params.images_full.length ? params.images_full : Array.isArray(params.images) && params.images.length ? params.images : params.image ? [params.image] : []).filter((image: unknown) => typeof image === "string" && image);
  const owner = payload.ownership || payload.customer;
  const sellerImage = payload.ownership ? payload.ownership.main_image : payload.customer?.logo;
  const phone = publicContact(params, payload.ownership?.mobile_number);
  const latitude = Number(params.latitude), longitude = Number(params.longitude);
  const breadcrumb = Array.isArray(payload.breadcrumb) ? payload.breadcrumb.filter((item: { id: number; title: string }) => Number.isInteger(item.id) && typeof item.title === "string") : [];
  const categoryId = payload.category_id ?? payload.category?.id ?? breadcrumb.at(-1)?.id;
  const mobileNumber = String(categoryId) === MOBILE_NUMBERS_CATEGORY
    ? mobileNumberFromListing(params.title, Array.isArray(params.fields)
      ? params.fields.find((field: { field_id?: unknown }) => Number(field?.field_id) === MOBILE_NUMBER_FIELD)?.value
      : undefined)
    : undefined;
  const category = String(categoryId ?? "");
  const adType = parseAdType(payload.ad_type);
  const description = typeof params.description === "string" ? params.description : "";
  const pricing = { id: payload.id, slug, current: params.price, before: params.price_before ?? payload.price_before, categoryId: category, adType };
  const active = typeof payload.status === "string" && payload.status.toLowerCase() === "active";
  const businessId = payload.ownership?.id;
  const [specs, inventory, business, related] = await Promise.all([
    sellerId ? [] : productSpecs(category, params.title, payload.fields?.length ? payload.fields : params.fields),
    active && (pricing.before == null || !(params.price_before_since ?? payload.price_before_since)) && adType === "offer" && !isJobCategory(category) && Number(params.price) > 0
      ? publicInventory() : null,
    businessId ? getOwnershipById(String(businessId), AbortSignal.timeout(1500)).catch(() => null) : null,
    !sellerId && Array.isArray(payload.same_category)
      ? toListings(payload.same_category.filter((product: ListingProduct) => String(product.id) !== String(payload.id) && product.id_slug !== slug && (!product.status || product.status.toLowerCase() === "active"))) : [],
  ]);
  const fallback = matchingPriceRow(pricing, inventory);
  const before = previousPrice(pricing, fallback ? [fallback] : []);
  const drop = params.price_drop_at ?? payload.price_drop_at;
  // Never splice evidence from two different reductions of the same listing.
  const sameDrop = fallback && Number(fallback.price_before) === before &&
    (drop == null || drop === fallback.price_drop_at) ? fallback : undefined;
  const evidence: DiscountEvidence = {
    price_before: before,
    price_drop_at: drop ?? sameDrop?.price_drop_at,
    price_before_since: params.price_before_since ?? payload.price_before_since ?? sameDrop?.price_before_since,
    lowest_price_30d: params.lowest_price_30d ?? payload.lowest_price_30d ?? sameDrop?.lowest_price_30d,
    discount_ends_at: params.discount_ends_at ?? payload.discount_ends_at ?? sameDrop?.discount_ends_at,
  };
  const reward = rewardFields(payload);
  const declared = publishedFacts(category, { ...params, ...payload }, specs);
  const facts = productFacts(category, params.title, description, declared, adType);
  const descriptionFacts = facts.filter(fact => !declared.includes(fact)).map(fact => fact.label);
  const updated = Date.parse(payload.updated_at);
  const published = Date.parse(payload.started_at || payload.created_at);
  const sellerName = payload.ownership
    ? payload.ownership.title?.trim() || business?.title?.trim() || "Biznes"
    : [owner?.name, owner?.last_name].filter(value => typeof value === "string").join(" ").trim();
  const seller = Number.isSafeInteger(owner?.id) && owner.id > 0 ? {
    id: owner.id, name: sellerName || "Elan sahibi",
    image: sellerImage ? new URL(sellerImage, AXTAR_API_BASE_URL).href : undefined,
    href: businessId ? `/ownerships/${owner.id}` : `/seller/${owner.id}?ad=${encodeURIComponent(slug)}`,
    memberSince: memberSince(businessId ? business?.created_at : owner.created_at),
    responseTime: responseTime(business?.response_stats ?? owner.response_stats),
    listingCount: businessId
      ? activeSellerCount(business?.status === "active" ? business.products_count : undefined)
      : activeSellerCount(owner.active_products_count),
  } : undefined;
  return {
    active, access: listingAccess(payload.status),
    listing: {
      ...(active ? discountFields(evidence, params.price, category, adType) : {}),
      ...(updated > published && updated <= Date.now() ? { updatedDate: new Intl.DateTimeFormat("az-AZ", {
        timeZone: "Asia/Baku", dateStyle: "short", timeStyle: "short",
      }).format(updated) } : {}),
      id: String(payload.id), slug: payload.id_slug, title: params.title,
      categoryId: category, priceAmount: Number(params.price) > 0 ? Number(params.price) : undefined,
      rewardEnabled: reward.enabled,
      price: adType === "lost" ? lostRewardLabel(reward.enabled, reward.amount) : salaryAmount(category, salaryFields(payload), params.price == null ? "" : formatPrice(params.price)),
      services: serviceWindows(payload.active_services),
      callSchedule: callSchedule(payload.call_schedule !== undefined ? payload.call_schedule :
        params.call_schedule !== undefined ? params.call_schedule : owner?.call_schedule),
      description, location: typeof params.city?.title === "string" ? params.city.title : "",
      image: images[0] || "", images, age: formatAge(payload.started_at || payload.created_at), level: payload.level || "simple", adType,
      ...(String(categoryId) === REGISTRATION_PLATES_CATEGORY ? { registrationPlate: plateFromListing(params) } : {}),
      ...(mobileNumber ? { mobileNumber } : {}),
      video: toVideo(payload.video), category: normalizeCatalogTitle(payload.category?.title || ""), phone, address: params.address || "",
      hasPhone: Boolean(phone) || payload.has_phone === true,
      ...(typeof payload.phone_mask === "string" && payload.phone_mask ? { phoneMask: payload.phone_mask } : {}),
      subway: params.subway?.title || "", views: Number.isSafeInteger(payload.view_count) && payload.view_count >= 0 ? payload.view_count : undefined,
      ...(params.latitude != null && params.longitude != null && String(params.latitude).trim() !== "" && String(params.longitude).trim() !== ""
        && (latitude !== 0 || longitude !== 0) && Number.isFinite(latitude) && Math.abs(latitude) <= 90 && Number.isFinite(longitude) && Math.abs(longitude) <= 180 ? { latitude, longitude } : {}),
      seller, sellerName,
      breadcrumb: breadcrumb.map((item: { id: number; title: string }) =>
        ({ ...item, title: normalizeCatalogTitle(item.title) })),
      specs: facts, descriptionFacts,
      offers: toOffers(payload.offers),
      ...(token ? { inactive: inactiveNotice(payload.inactive_notice) } : {}),
    },
    related: relatedListings(params.title, related, adType),
  };
}

// Metadata and the page render can request the same detail in a single render.
// React memoization is request-scoped, including the optional owner token.
export const getProductBySlug = cache((slug: string, token?: string) => loadProductBySlug(slug, token));

export async function getIndividualSellerListing(slug: string, sellerId: number) {
  const result = await loadProductBySlug(slug, undefined, sellerId);
  return result?.listing.seller ? result.listing : null;
}

export async function getProducts(): Promise<Listing[]> {
  try {
    const response = await fetch(PRODUCTS_API_URL, {
      headers: { Accept: "application/json" },
      next: { revalidate: 60 },
    });

    if (!response.ok) return fallbackListings;

    const payload = (await response.json()) as ProductsResponse;
    if (payload.success === false || !Array.isArray(payload.data)) {
      return fallbackListings;
    }

    return await toListings(payload.data.filter((product) => !product.status || product.status === "active"));
  } catch (error) {
    console.error("Could not load Axtar.az products:", error);
    return fallbackListings;
  }
}
