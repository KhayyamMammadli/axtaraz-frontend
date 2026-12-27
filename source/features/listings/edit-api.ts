import { isJobCategory } from "@/features/search/price-range";
import { callSchedule } from "./listing-editor-fields";
import { productInputs, salaryFields, salaryPeriod } from "./listing-facts";
import { propertyRecord, type PropertyRecord } from "@/features/search/property-record";
import { AXTAR_API_BASE_URL } from "@/features/axtar-api";
import { isImageFileName } from "@/features/uploads/image-file-name";
import { parseAdType, type AdType } from "./ad-types";
import { attributeId } from "./form-attributes";
import type { VideoInfo } from "@/features/uploads/upload-video";

export type ListingField = { field_id: number; value: string };
/** A dynamic input of the category form (admin: form element → form group → category) */
export type ListingFieldOption = {
  code?: string;
  id: number;
  title: string;
  type: string;
  required: boolean;
  placeholder: string | null;
  min: number | null;
  max: number | null;
  options: { index: string; value: string; disabled: boolean }[];
};
export type EditableListing = {
  id: number;
  categoryId: number;
  cityId: number;
  subwayId?: number;
  ownershipId?: number;
  title: string;
  price: number | null;
  description: string;
  address: string;
  phone?: string;
  property?: PropertyRecord;
  salaryPeriod?: string;
  salaryNegotiable?: boolean;
  productInputs?: ReturnType<typeof productInputs>;
  callSchedule?: string;
  coordinates: { latitude: number; longitude: number } | null;
  photos: { url: string; filename: string }[];
  coverFilename?: string;
  fields: ListingField[];
  adType: AdType;
  lostAt: string;
  estimatedAt: string;
  rewardEnabled: boolean;
  rewardAmount: string;
  /** The video of the ad (any status), the ad is premium now */
  video: VideoInfo | null;
  level: string;
};

export function validListingId(value: string) {
  return typeof value === "string" && /^[1-9]\d*$/.test(value) && Number.isSafeInteger(Number(value));
}

export async function getEditableListing(id: string, token: string): Promise<EditableListing | null> {
  if (!validListingId(id)) return null;
  const response = await fetch(new URL(`my/products/${id}`, AXTAR_API_BASE_URL), {
    headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(12000),
  });
  if ([401, 403, 404].includes(response.status)) return null;
  if (!response.ok) throw new Error("Elan məlumatları yüklənmədi.");
  const payload = await response.json();
  const product = payload.params;
  // A lost ad may be stored without a price: the editor then opens with an empty price field
  const salary = salaryFields(payload);
  const salaryNegotiable = isJobCategory(String(payload.category_id)) && salary.salary_negotiable === true;
  const price = salaryNegotiable || product?.price == null || (typeof product.price === "string" && !product.price.trim())
    ? null : Number(product.price);
  if (payload.success === false || payload.id !== Number(id) || !product || typeof product.title !== "string" ||
      (price !== null && !Number.isFinite(price)) || !Number.isSafeInteger(payload.category_id) || !Number.isSafeInteger(product.city_id)) {
    throw new Error("Elanın redaktə məlumatı düzgün deyil.");
  }

  const filenames: unknown[] = Array.isArray(product.image_files) ? product.image_files : [];
  const urls: unknown[] = Array.isArray(product.images) && product.images.length ? product.images : [product.image];
  const photos = Array.from({ length: Math.max(filenames.length, urls.length) }, (_, index) => {
    const file = filenames[index];
    const source = urls[index];
    const url = typeof source === "string" && /^https?:\/\//.test(source)
      ? source
      : isImageFileName(file) ? `https://storage.axtar.az/uploads/products/middle/${file}` : "";
    if (!url) return null;
    const filename = isImageFileName(file) ? file : new URL(url).pathname.split("/").pop();
    return filename && isImageFileName(filename) ? { url, filename: filename.split("/").at(-1)! } : null;
  }).filter(photo => photo !== null);

  const latitude = product.latitude == null ? NaN : Number(product.latitude);
  const longitude = product.longitude == null ? NaN : Number(product.longitude);
  const coordinates = Number.isFinite(latitude) && Math.abs(latitude) <= 90 &&
    Number.isFinite(longitude) && Math.abs(longitude) <= 180 ? { latitude, longitude } : null;
  const fields: ListingField[] = Array.isArray(product.fields) ? product.fields.flatMap((field: { field_id?: number; value?: unknown }) => {
    if (!Number.isSafeInteger(field?.field_id)) return [];
    const id = Number(field.field_id);
    const value = typeof field.value === "boolean" && [8, 9, 144].includes(id) ? Number(field.value) : field.value;
    return typeof value === "string" || typeof value === "number" ? [{ field_id: id, value: String(value) }] : [];
  }) : [];

  return {
    id: payload.id,
    categoryId: payload.category_id,
    cityId: product.city_id,
    subwayId: product.subway_id ?? undefined,
    ownershipId: payload.ownership_id ?? undefined,
    title: product.title,
    price,
    description: typeof product.description === "string" ? product.description : "",
    address: typeof product.address === "string" ? product.address : "",
    property: propertyRecord(product),
    salaryPeriod: salaryPeriod(salary.salary_period) ?? undefined,
    salaryNegotiable,
    productInputs: productInputs({ ...product, ...payload }),
    callSchedule: JSON.stringify(callSchedule(payload.call_schedule === undefined ? product.call_schedule : payload.call_schedule)),
    phone: typeof product.contact_number === "string" ? product.contact_number : undefined,
    coordinates,
    photos,
    coverFilename: typeof product.image === "string" ? product.image.split("/").at(-1) : undefined,
    fields,
    adType: parseAdType(payload.ad_type),
    lostAt: typeof product.lost_at === "string" ? product.lost_at : "",
    estimatedAt: typeof product.estimated_at === "string" ? product.estimated_at : "",
    rewardEnabled: product.reward_enabled === true,
    rewardAmount: product.reward_amount == null ? "" : String(product.reward_amount),
    video: payload.video && typeof payload.video.id === "string" && payload.video.status === "ready" ? payload.video as VideoInfo : null,
    level: typeof payload.level === "string" ? payload.level : "simple",
  };
}

export async function getListingFieldOptions(categoryId: string, { revalidate, signal }: { revalidate?: number; signal?: AbortSignal } = {}): Promise<ListingFieldOption[]> {
  const url = new URL("form-elements/inputs", AXTAR_API_BASE_URL);
  url.searchParams.set("category_id", categoryId);
  const response = await fetch(url, {
    headers: { Accept: "application/json" },
    ...(revalidate === undefined ? { cache: "no-store" } : { next: { revalidate } }),
    signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(10000)]) : AbortSignal.timeout(10000),
  });
  // A category without a form group has no extra inputs
  if (response.status === 404) return [];
  if (!response.ok) throw new Error("Kateqoriya xüsusiyyətləri yüklənmədi.");
  const payload = await response.json();
  if (payload.success === false || !Array.isArray(payload.data?.form_elements)) throw new Error("Kateqoriya xüsusiyyətləri yüklənmədi.");
  type RawOption = { index?: unknown; value?: unknown; is_disabled?: unknown };
  type RawElement = { code?: string; key_name?: string; id?: number; title?: string; type?: string; required?: boolean; placeholder?: string | null; min?: number | null; max?: number | null; options?: RawOption[] };
  return (payload.data.form_elements as RawElement[]).flatMap(item =>
    // The map of the ad is the address picker, files are not typed here
    Number.isSafeInteger(item.id) && typeof item.title === "string" && typeof item.type === "string" && !["map", "file", "option"].includes(item.type) ? [{
      id: Number(item.id),
      ...(typeof item.code === "string" ? { code: item.code } : attributeId(item.key_name) ? { code: item.key_name } : {}),
      title: item.title,
      type: item.type,
      required: item.required === true,
      placeholder: typeof item.placeholder === "string" ? item.placeholder : null,
      min: Number.isFinite(item.min) ? Number(item.min) : null,
      max: Number.isFinite(item.max) ? Number(item.max) : null,
      options: Array.isArray(item.options) ? item.options.flatMap(option =>
        (typeof option.index === "string" || typeof option.index === "number") && (typeof option.value === "string" || typeof option.value === "number")
          ? [{ index: String(option.index), value: String(option.value), disabled: option.is_disabled === true }] : []) : [],
    }] : []);
}
