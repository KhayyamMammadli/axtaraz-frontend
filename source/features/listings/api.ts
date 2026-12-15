import { usesCatalogForm } from "@/features/search/catalog-scope";
import { productSpecs } from "./product-detail-specs";
import { AXTAR_API_BASE_URL } from "@/features/axtar-api";
import { AUDIO_PRODUCT_TYPE_FIELD } from "@/features/search/audio-product-types";
import { getPropertyFilterFields } from "@/features/search/property-filter-fields";
import { propertyLocationFields } from "@/features/search/property-geography";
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

export type ListingProduct = {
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
  category?: { id?: number | string } | null;
  level?: string;
  ad_type?: string;
  status?: string;
  started_at?: string;
  price_before?: number | string | null;
  ownership_id?: number | string | null;
  fields?: { field_id: number; value: string | number }[];
  params?: { fields?: ListingProduct["fields"]; address?: string | null };
  ownership?: { id: number; title?: string | null } | null;
  video?: { poster_url?: string | null; preview_url?: string | null; url?: string | null; autoplay?: boolean } | null;
};

/** `video` of the product API: only a video with a playable preview is shown */
export function toVideo(video: ListingProduct["video"]): ListingVideo | undefined {
  const preview = video?.preview_url, poster = video?.poster_url;
  if (typeof preview !== "string" || !/^https?:\/\//.test(preview) || typeof poster !== "string") return undefined;
  return { posterUrl: poster, previewUrl: preview, ...(typeof video?.url === "string" && /^https?:\/\//.test(video.url) ? { url: video.url } : {}), autoplay: video?.autoplay === true };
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
  const amount = Number(value);
  if (!Number.isFinite(amount)) return String(value);
  return `${new Intl.NumberFormat("az-AZ", { maximumFractionDigits: 2 }).format(amount)} ₼`;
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
  const subwayId = Number(product.subway_id);
  const propertyFields = getPropertyFilterFields(categoryId);
  const catalogForm = usesCatalogForm(categoryId);
  const filterIds = new Set([
    ...[...propertyFields, ...getTransportFilterFields(categoryId)].map(field => field.id),
    ...(propertyFields.length ? propertyLocationFields : []),
    ...getElectronicsFilterFields(categoryId).map(field => field.native),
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
  return {
    id: String(product.id),
    slug: product.id_slug,
    title: product.title,
    price: formatPrice(product.price),
    priceAmount: product.price != null && product.price !== "" && Number.isFinite(Number(product.price)) ? Number(product.price) : undefined,
    audioTypeFieldValue,
    ...(Object.keys(fieldValues).length ? { formFieldValues: fieldValues } : {}),
    oldPrice: product.price_before != null && Number(product.price_before) > Number(product.price) ? formatPrice(product.price_before) : undefined,
    location,
    subwayId: Number.isSafeInteger(subwayId) && subwayId > 0 ? subwayId : undefined,
    age: formatAge(product.started_at),
    image: product.image || product.images?.[0] || "",
    images: Array.isArray(product.images) ? product.images.filter((image) => typeof image === "string" && image) : undefined,
    level: product.level || "simple",
    adType: parseAdType(product.ad_type),
    video: toVideo(product.video),
    description: product.description,
    ...(propertyFields.length && typeof (product.address ?? product.params?.address) === "string"
      ? { address: product.address ?? product.params?.address ?? undefined } : {}),
    ...(categoryId === REGISTRATION_PLATES_CATEGORY ? { registrationPlate: plateFromListing(product) } : {}),
    ...(categoryId === MOBILE_NUMBERS_CATEGORY ? { mobileNumber: mobileNumberFromListing(product.title, fieldValues[MOBILE_NUMBER_FIELD]) } : {}),
  };
}

function listingBusinessId(product: ListingProduct) {
  const id = Number(product.ownership?.id ?? product.ownership_id);
  return Number.isSafeInteger(id) && id > 0 ? id : undefined;
}

async function getListingBusinessDetails(ids: number[]) {
  const details = new Map<number, { name: string; featured: boolean }>();
  const deadline = AbortSignal.timeout(3500);
  for (let start = 0; start < ids.length && !deadline.aborted; start += 8) {
    await Promise.all(ids.slice(start, start + 8).map(async id => {
      const business = await getOwnershipById(String(id), deadline).catch(() => null);
      if (business) details.set(id, { name: business.title.trim(), featured: isFeaturedBusiness(business) });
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
      if (name) listing.business = { id, name, featured: business?.featured };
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
export async function getProductBySlug(slug: string, token?: string): Promise<{ listing: Listing; related: Listing[]; active: boolean } | null> {
  if (!slug || slug.length > 300 || /[\s/\\?#]/.test(slug)) return null;
  const response = await fetch(`${PRODUCTS_API_URL}/${encodeURIComponent(slug)}`, token
    ? { headers: { Accept: "application/json", Authorization: `Bearer ${token}` }, cache: "no-store", signal: AbortSignal.timeout(12000) }
    : { headers: { Accept: "application/json" }, next: { revalidate: 60 }, signal: AbortSignal.timeout(12000) });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error("Elan məlumatları yüklənmədi.");
  const payload = await response.json();
  if (payload.success === false) return null;
  const params = payload.params;
  if (!Number.isInteger(payload.id) || payload.id_slug !== slug || !params || typeof params.title !== "string" || (params.price != null && !["string", "number"].includes(typeof params.price))) throw new Error("Elan API cavabı düzgün deyil.");
  const images: string[] = (Array.isArray(params.images_full) && params.images_full.length ? params.images_full : Array.isArray(params.images) && params.images.length ? params.images : params.image ? [params.image] : []).filter((image: unknown) => typeof image === "string" && image);
  const owner = payload.ownership || payload.customer;
  const sellerName = owner ? owner.title || [owner.name, owner.last_name].filter(Boolean).join(" ") : "";
  const sellerImage = payload.ownership ? payload.ownership.main_image : payload.customer?.logo;
  const phone = payload.ownership?.mobile_number?.trim() || params.contact_number?.trim() || "";
  const latitude = Number(params.latitude), longitude = Number(params.longitude);
  const breadcrumb = Array.isArray(payload.breadcrumb) ? payload.breadcrumb.filter((item: { id: number; title: string }) => Number.isInteger(item.id) && typeof item.title === "string") : [];
  const categoryId = payload.category_id ?? payload.category?.id ?? breadcrumb.at(-1)?.id;
  const mobileNumber = String(categoryId) === MOBILE_NUMBERS_CATEGORY
    ? mobileNumberFromListing(params.title, Array.isArray(params.fields)
      ? params.fields.find((field: { field_id?: unknown }) => Number(field?.field_id) === MOBILE_NUMBER_FIELD)?.value
      : undefined)
    : undefined;
  const before = params.price_before ?? payload.price_before;
  const discounted = (typeof before === "string" || typeof before === "number")
    && params.price != null && String(params.price).trim() !== "" && Number(params.price) >= 0
    && Number.isFinite(Number(before)) && Number(before) > Number(params.price);
  return {
    active: typeof payload.status === "string" && payload.status.toLowerCase() === "active",
    listing: {
      ...(discounted ? { oldPrice: formatPrice(before) } : {}),
      id: String(payload.id), slug: payload.id_slug, title: params.title, price: params.price == null ? "" : formatPrice(params.price),
      description: params.description || "", location: typeof params.city?.title === "string" ? params.city.title : "",
      image: images[0] || "", images, age: formatAge(payload.started_at || payload.created_at), level: payload.level || "simple", adType: parseAdType(payload.ad_type),
      ...(String(categoryId) === REGISTRATION_PLATES_CATEGORY ? { registrationPlate: plateFromListing(params) } : {}),
      ...(mobileNumber ? { mobileNumber } : {}),
      video: toVideo(payload.video), category: payload.category?.title || "", phone, address: params.address || "",
      subway: params.subway?.title || "", views: typeof payload.view_count === "number" ? payload.view_count : 0,
      ...(params.latitude != null && params.longitude != null && String(params.latitude).trim() !== "" && String(params.longitude).trim() !== ""
        && (latitude !== 0 || longitude !== 0) && Number.isFinite(latitude) && Math.abs(latitude) <= 90 && Number.isFinite(longitude) && Math.abs(longitude) <= 180 ? { latitude, longitude } : {}),
      ...(sellerName ? { seller: { id: owner.id, name: sellerName, image: sellerImage ? new URL(sellerImage, AXTAR_API_BASE_URL).href : undefined, href: payload.ownership ? `/ownerships/${owner.id}` : `/seller/${owner.id}` } } : {}),
      breadcrumb: breadcrumb.map((item: { id: number; title: string }) =>
        item.id === 2 && item.title === "Elektroika" ? { ...item, title: "Elektronika" } : item),
      specs: await productSpecs(String(categoryId ?? ""), params.title, payload.fields?.length ? payload.fields : params.fields),
      offers: toOffers(payload.offers),
      ...(token && payload.inactive_notice && typeof payload.inactive_notice.status === "string" ? { inactive: { status: payload.inactive_notice.status, label: String(payload.inactive_notice.label || ""), reason: typeof payload.inactive_notice.reason === "string" ? payload.inactive_notice.reason : "" } } : {}),
    },
    related: Array.isArray(payload.same_category) ? await toListings(payload.same_category.filter((product: ListingProduct) => product.id !== payload.id && (!product.status || product.status === "active"))) : [],
  };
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
