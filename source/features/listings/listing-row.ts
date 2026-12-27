// Client-safe: one row of the product / search APIs -> a listing card. Used by the server (features/listings/api.ts)
// and by the browser (search results loaded straight from api.axtar.az, features/search/browser-results.tsx).
import { readServiceSlots } from "@/features/search/service-slots";
import { serviceWindows, type BrandingTerm } from "./listing-services";
import { listingPriceAmount, salaryAmount, salaryFields, salaryPeriod, rewardFields, type ExtraFacts } from "./listing-facts";
import { lostRewardLabel } from "./listing-submission";
import { normalizeCatalogTitle } from "./catalog-title";
import { propertyRecord, type PropertyFields } from "@/features/search/property-record";
import { usesCatalogForm } from "@/features/search/catalog-scope";
import { previousPrice } from "./product-detail-facts";
import { AUDIO_PRODUCT_TYPE_FIELD } from "@/features/search/audio-product-types";
import { getPropertyFilterFields, isDomesticPropertyCategory } from "@/features/search/property-filter-fields";
import { propertyLocationFields, propertyRegion } from "@/features/search/property-geography";
import { getTransportFilterFields } from "@/features/search/transport-filter-fields";
import { getElectronicsFilterFields } from "@/features/search/electronics-filters";
import { getServiceFilterFields } from "@/features/search/service-filters";
import type { Listing, ListingVideo } from "./data";
import { attributeLine } from "./form-attributes";
import { parseAdType } from "./ad-types";
import { plateFromListing, REGISTRATION_PLATES_CATEGORY } from "./registration-plates";
import { mobileNumberFromListing, MOBILE_NUMBER_FIELD, MOBILE_NUMBERS_CATEGORY } from "./mobile-numbers";

export type ListingProduct = PropertyFields & ExtraFacts & {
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
  price_before?: number | string | null;
  discount_ends_at?: string | null;
  ownership_id?: number | string | null;
  fields?: { field_id: number; value: string | number; title?: string | null; key_name?: string | null; type?: string | null }[];
  params?: PropertyFields & ExtraFacts & { reward_enabled?: boolean | null; reward_amount?: number | string | null; service_slots?: unknown; fields?: ListingProduct["fields"]; address?: string | null };
  ownership?: { id: number; title?: string | null; package?: BrandingTerm | null } | null;
  video?: { poster_url?: string | null; preview_url?: string | null; url?: string | null; autoplay?: boolean } | null;
};

/** `video` of the product API: only a video with a playable preview is shown */
export function toVideo(video: ListingProduct["video"]): ListingVideo | undefined {
  const preview = video?.preview_url, poster = video?.poster_url;
  if (typeof preview !== "string" || !/^https?:\/\//.test(preview) || typeof poster !== "string") return undefined;
  return { posterUrl: poster, previewUrl: preview, ...(typeof video?.url === "string" && /^https?:\/\//.test(video.url) ? { url: video.url } : {}), autoplay: video?.autoplay === true };
}


export function formatPrice(value: number | string) {
  if (typeof value === "string" && !value.trim()) return "";
  const amount = Number(value);
  if (!Number.isFinite(amount)) return String(value);
  return `${new Intl.NumberFormat("az-AZ", { maximumFractionDigits: 2 }).format(amount)} ₼`;
}

export function formatAge(value?: string) {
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

export function toListing(product: ListingProduct, location: string, searchCategoryId?: string): Listing {
  const category = product.category_id ?? product.category?.id ?? searchCategoryId;
  const categoryId = category == null ? undefined : String(category);
  const adType = parseAdType(product.ad_type);
  const before = previousPrice({
    id: product.id, slug: product.id_slug, current: product.price,
    before: product.price_before, categoryId: categoryId ?? "", adType,
  });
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
  const fieldLines = new Set<string>();
  let audioTypeFieldValue: string | number | undefined;
  for (const fields of [product.params?.fields, product.fields]) {
    if (!Array.isArray(fields)) continue;
    for (const field of fields) {
      const id = Number(field?.field_id);
      const value = typeof field?.value === "boolean" ? Number(field.value) : field?.value;
      if (typeof value !== "number" && typeof value !== "string") continue;
      const line = attributeLine(field);
      if (line) fieldLines.add(line);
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
    ...(fieldLines.size ? { fieldLines: [...fieldLines].join("\n") } : {}),
    oldPrice: before !== undefined ? formatPrice(before) : undefined,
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

export function listingBusinessId(product: ListingProduct) {
  const id = Number(product.ownership?.id ?? product.ownership_id);
  return Number.isSafeInteger(id) && id > 0 ? id : undefined;
}

