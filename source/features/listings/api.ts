import { type DiscountEvidence } from "./discount";
import { brandingDeadline } from "./listing-services";
import { responseTime } from "@/features/ownerships/business-contact";
import { callSchedule } from "./listing-editor-fields";
import { listingAccess } from "./listing-recovery";
import { publicContact } from "./listing-contact";
import { serviceWindows } from "./listing-services";
import { activeSellerCount, inactiveNotice, publishedFacts, salaryAmount, salaryFields, rewardFields } from "./listing-facts";
import { lostRewardLabel } from "./listing-submission";
import { relatedListings } from "./related-listings";
import { cache } from "react";
import { normalizeCatalogTitle } from "./catalog-title";
import { isJobCategory } from "@/features/search/price-range";
import { publicInventory } from "@/features/search/public-search";
import { memberSince, matchingPriceRow, previousPrice, productFacts } from "./product-detail-facts";
import { belongsToIndividual } from "./seller-inventory";
import { productSpecs } from "./product-detail-specs";
import { AXTAR_API_BASE_URL } from "@/features/axtar-api";
import { isFeaturedBusiness } from "@/features/ownerships/featured-business";
import { getOwnershipById } from "@/features/ownerships/public-ownership";
import { businessPublicHref } from "@/features/ownerships/business-address";
import { listings as fallbackListings, type Listing, type Offer, type OfferType } from "./data";
import { parseAdType } from "./ad-types";
import { getPublicPlaces } from "./places-api";
import { plateFromListing, REGISTRATION_PLATES_CATEGORY } from "./registration-plates";
import { mobileNumberFromListing, MOBILE_NUMBER_FIELD, MOBILE_NUMBERS_CATEGORY } from "./mobile-numbers";
import { discountFields, formatAge, formatPrice, listingBusinessId, toListing, toVideo, type ListingProduct } from "./listing-row";

export { toListing, toVideo, type ListingProduct };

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

async function getListingBusinessDetails(ids: number[]) {
  const details = new Map<number, { name: string; featured: boolean; href: string; brandUntil?: number }>();
  const deadline = AbortSignal.timeout(3500);
  for (let start = 0; start < ids.length && !deadline.aborted; start += 8) {
    await Promise.all(ids.slice(start, start + 8).map(async id => {
      const business = await getOwnershipById(String(id), deadline).catch(() => null);
      if (business) details.set(id, { name: business.title.trim(), featured: isFeaturedBusiness(business), href: businessPublicHref(business), brandUntil: brandingDeadline(business.package) });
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
      if (name) listing.business = { id, name, featured: business?.featured, href: business?.href, ...(brandUntil !== undefined && { brandUntil }) };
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
    publicHref: business ? businessPublicHref(business) : undefined,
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
