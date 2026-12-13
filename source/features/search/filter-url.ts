import type { SearchFilters } from "./api";
import { AUDIO_VIDEO_CATEGORY, isAudioProductType } from "./audio-product-types";
import { APARTMENTS_CATEGORY, APARTMENT_TRANSACTION_FIELD, isApartmentTransaction } from "./apartment-transaction";

/**
 * Filters of /full-search in the URL:
 *   category=<id>  audio_type=<type>  price_from= price_to=  sort=newest|oldest|cheap|expensive
 *   a<field id>=<value> (repeated: any of them)   r<field id>=<min>~<max>
 * Other params (title, location, metro, photo, match) are kept as they are.
 */
export type UrlParams = Record<string, string | string[] | undefined>;

export const SORTS = { newest: "Ən yenilər", oldest: "Ən köhnələr", cheap: "Ən ucuz", expensive: "Ən bahalı" } as const;
export const isSearchSort = (value: string | undefined): value is keyof typeof SORTS => value !== undefined && Object.hasOwn(SORTS, value);
const number = (value: string | undefined) => value && /^\d+([.,]\d+)?$/.test(value.trim()) ? value.trim().replace(",", ".") : undefined;
const first = (value: string | string[] | undefined) => Array.isArray(value) ? value[0] : value;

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
  filters.priceFrom = number(first(params.price_from));
  filters.priceTo = number(first(params.price_to));
  const sort = first(params.sort);
  if (isSearchSort(sort)) filters.sortBy = sort;
  for (const [key, value] of Object.entries(params)) {
    const attr = /^a(\d+)$/.exec(key), range = /^r(\d+)$/.exec(key);
    if (attr && value !== undefined) {
      const candidates = [...new Set([value].flat().filter(item => item && item.length <= 255))].slice(0, 30);
      const values = filters.categoryId === APARTMENTS_CATEGORY && attr[1] === String(APARTMENT_TRANSACTION_FIELD)
        ? candidates.filter(isApartmentTransaction) : candidates;
      if (values.length) filters.attrs![attr[1]] = values;
    }
    if (range && typeof first(value) === "string") {
      const [min, max] = first(value)!.split("~");
      if (number(min) || number(max)) filters.ranges![range[1]] = { min: number(min), max: number(max) };
    }
  }
  return filters;
}

/** The query string of the filters, keeping the params of the page which are not filters */
export function filtersToQuery(current: URLSearchParams, filters: SearchFilters): string {
  const next = new URLSearchParams();
  current.forEach((value, key) => {
    if (!/^(category|audio_type|price_from|price_to|sort|a\d+|r\d+)$/.test(key)) next.append(key, value);
  });
  if (filters.categoryId) next.set("category", filters.categoryId);
  if (filters.categoryId === AUDIO_VIDEO_CATEGORY && isAudioProductType(filters.audioType)) next.set("audio_type", filters.audioType);
  if (filters.priceFrom) next.set("price_from", filters.priceFrom);
  if (filters.priceTo) next.set("price_to", filters.priceTo);
  if (filters.sortBy) next.set("sort", filters.sortBy);
  for (const [field, values] of Object.entries(filters.attrs ?? {})) values.forEach(value => next.append(`a${field}`, value));
  for (const [field, range] of Object.entries(filters.ranges ?? {})) if (range.min || range.max) next.set(`r${field}`, `${range.min ?? ""}~${range.max ?? ""}`);
  return next.toString();
}
