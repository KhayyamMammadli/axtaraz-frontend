import type { SearchFilters } from "./api";
import { normalizeSearchPrice } from "./price-range";
import { isSellerType } from "./seller-types";
import { AUDIO_VIDEO_CATEGORY, isAudioProductType } from "./audio-product-types";
import { getPropertyFilterFields } from "./property-filter-fields";
import { isPropertyOption, isPropertyRange } from "./property-filter-values";
import { getTransportFilterFields } from "./transport-filter-fields";
import { isTransportOption, isTransportRange } from "./transport-filter-values";

/**
 * Filters of /full-search in the URL:
 *   category=<id>  audio_type=<type>  seller=business|individual  price_from= price_to=  sort=newest|oldest|cheap|expensive
 *   a<field id>=<value> (repeated: any of them)   r<field id>=<min>~<max>
 *   rfloor=<min>~<max>   afloor_position=<choice>   adeed=yes|no   arepair=<choice>   aoffice_building=<choice>
 *   atire_size=<measurement>   arim_diameter=<inches>   atire_season=<choice>
 * Other params (title, location, metro, photo, match) are kept as they are.
 */
export type UrlParams = Record<string, string | string[] | undefined>;

export const SORTS = { newest: "Ən yenilər", oldest: "Ən köhnələr", cheap: "Ən ucuz", expensive: "Ən bahalı" } as const;
export const isSearchSort = (value: string | undefined): value is keyof typeof SORTS => value !== undefined && Object.hasOwn(SORTS, value);
const number = (value: string | undefined) => value && /^\d+([.,]\d+)?$/.test(value.trim()) ? value.trim().replace(",", ".") : undefined;
const first = (value: string | string[] | undefined) => Array.isArray(value) ? value[0] : value;
export const attributeFilterKey = /^a(\d+|floor_position|deed|repair|office_building|tire_size|rim_diameter|tire_season)$/;
export const rangeFilterKey = /^r(\d+|floor)$/;

export function searchParamsRecord(params: URLSearchParams): UrlParams {
  const result: UrlParams = Object.create(null);
  params.forEach((value, key) => {
    const existing = result[key];
    result[key] = existing === undefined ? value : [existing, value].flat();
  });
  return result;
}

export function parseFilters(params: UrlParams): SearchFilters {
  const filters: SearchFilters = { attrs: {}, ranges: {} };
  const category = first(params.category);
  if (category && /^\d+$/.test(category)) filters.categoryId = category;
  const audioType = first(params.audio_type);
  if (filters.categoryId === AUDIO_VIDEO_CATEGORY && isAudioProductType(audioType)) filters.audioType = audioType;
  const seller = first(params.seller);
  if (isSellerType(seller)) filters.sellerType = seller;
  filters.priceFrom = normalizeSearchPrice(first(params.price_from));
  filters.priceTo = normalizeSearchPrice(first(params.price_to));
  const sort = first(params.sort);
  if (isSearchSort(sort)) filters.sortBy = sort;
  const propertyFields = getPropertyFilterFields(filters.categoryId);
  const transportFields = getTransportFilterFields(filters.categoryId);
  for (const [key, value] of Object.entries(params)) {
    const attr = attributeFilterKey.exec(key), range = rangeFilterKey.exec(key);
    if (attr && value !== undefined) {
      const candidates = [...new Set([value].flat().filter(item => item && item.length <= 255))].slice(0, 30);
      const field = propertyFields.find(field => String(field.id) === attr[1]);
      const transport = transportFields.find(field => String(field.id) === attr[1]);
      if (!field && !transport && !/^\d+$/.test(attr[1])) continue;
      const values = field ? candidates.filter(value => isPropertyOption(field, value)) : transport
        ? candidates.filter(value => isTransportOption(transport, value) || Boolean(typeof transport.id === "number" && transport.options && /^\d{1,9}$/.test(value)))
        : candidates;
      if (values.length) filters.attrs![attr[1]] = values;
    }
    if (range && typeof first(value) === "string") {
      const [from, to] = first(value)!.split("~");
      const min = number(from), max = number(to);
      const field = propertyFields.find(field => String(field.id) === range[1]);
      if (!field && !/^\d+$/.test(range[1])) continue;
      const transport = transportFields.find(field => field.id === Number(range[1]));
      if (field && !isPropertyRange(field)) continue;
      if (field?.kind === "floor" && [min, max].some(value => value !== undefined && (!Number.isSafeInteger(Number(value)) || Number(value) < 1))) continue;
      if (transport && (!isTransportRange(transport) || [min, max].some(value => value !== undefined && !Number.isSafeInteger(Number(value))))) continue;
      if ((field || transport) && min !== undefined && max !== undefined && Number(min) > Number(max)) continue;
      if (min || max) filters.ranges![range[1]] = { min, max };
    }
  }
  for (const field of [...propertyFields, ...transportFields]) {
    if (field.requires && !filters.attrs?.[field.requires.id]?.includes(field.requires.value)) delete filters.attrs![field.id];
  }
  return filters;
}

/** The query string of the filters, keeping the params of the page which are not filters */
export function filtersToQuery(current: URLSearchParams, filters: SearchFilters): string {
  const next = new URLSearchParams();
  current.forEach((value, key) => {
    if (!/^(category|audio_type|seller|price_from|price_to|sort)$/.test(key) && !attributeFilterKey.test(key) && !rangeFilterKey.test(key)) next.append(key, value);
  });
  if (filters.categoryId) next.set("category", filters.categoryId);
  if (filters.categoryId === AUDIO_VIDEO_CATEGORY && isAudioProductType(filters.audioType)) next.set("audio_type", filters.audioType);
  if (filters.sellerType) next.set("seller", filters.sellerType);
  if (filters.priceFrom) next.set("price_from", filters.priceFrom);
  if (filters.priceTo) next.set("price_to", filters.priceTo);
  if (filters.sortBy) next.set("sort", filters.sortBy);
  for (const [field, values] of Object.entries(filters.attrs ?? {})) values.forEach(value => next.append(`a${field}`, value));
  for (const [field, range] of Object.entries(filters.ranges ?? {})) if (range.min || range.max) next.set(`r${field}`, `${range.min ?? ""}~${range.max ?? ""}`);
  return next.toString();
}
