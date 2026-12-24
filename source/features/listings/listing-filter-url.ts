import { hasPostingTopics } from "./catalog-additions";
import { AD_TYPE_VALUES } from "@/features/listings/ad-types";
import { clearIrrelevantFilters } from "@/features/search/filter-relevance";
import type { FilterRanges } from "@/features/filters/filter-panel";
import type { SearchFilters } from "@/features/search/api";
import { attributeFilterKey, filtersToQuery, isSearchSort, rangeFilterKey } from "@/features/search/filter-url";
import { AUDIO_VIDEO_CATEGORY, isAudioProductType } from "@/features/search/audio-product-types";
import { FOREIGN_PROPERTY_CATEGORY, isDomesticPropertyCategory } from "@/features/search/property-filter-fields";
import { BAKU, PROPERTY_DISTRICT_FIELD, PROPERTY_LANDMARK_FIELD, PROPERTY_SETTLEMENT_FIELD, canonicalPropertyRegion, propertyDistrictRegions, propertySettlementRegions } from "@/features/search/property-geography";
import { isSellerType } from "@/features/search/seller-types";
import { normalizeSearchPrice } from "@/features/search/price-range";
import { OTHER_SERVICES_CATEGORY } from "@/features/search/service-filters";

/** Read the location even for old property links that only specify a district or metro. */
export function listingFilterSelection(filters: SearchFilters, searchParams: Pick<URLSearchParams, "getAll">) {
  const domesticProperty = isDomesticPropertyCategory(filters.categoryId);
  const domesticLocations = filters.categoryId !== FOREIGN_PROPERTY_CATEGORY;
  const locationValues = domesticLocations ? searchParams.getAll("location").filter(Boolean) : [];
  const appliedMetros = domesticLocations ? searchParams.getAll("metro").filter(Boolean) : [];
  const attributes = filters.attrs;
  const legacyRegions = [
    ...(attributes?.[PROPERTY_DISTRICT_FIELD] ?? []).map(id => propertyDistrictRegions[id]),
    ...(attributes?.[PROPERTY_SETTLEMENT_FIELD] ?? []).map(id => propertySettlementRegions[id]),
    ...(appliedMetros.length || attributes?.[PROPERTY_LANDMARK_FIELD]?.length ? [BAKU] : []),
  ].filter(Boolean);
  const appliedLocations = domesticProperty
    ? [...new Set(locationValues.length ? locationValues.map(canonicalPropertyRegion) : legacyRegions)]
    : locationValues;
  const showMetro = domesticProperty || appliedMetros.length > 0;

  const initialValues: Record<string, string[]> = {};
  if (filters.sortBy) initialValues.sort = [filters.sortBy];
  if (filters.categoryId) initialValues.category = [filters.categoryId];
  if (filters.audioType) initialValues.audioType = [filters.audioType].flat();
  if (filters.adTypes) initialValues.adType = filters.adTypes;
  if (filters.sellerType) initialValues.seller = [filters.sellerType];
  if (appliedLocations.length) initialValues.location = appliedLocations;
  if (appliedMetros.length && (!domesticProperty || appliedLocations.includes(BAKU))) initialValues.metro = appliedMetros;
  for (const [field, values] of Object.entries(filters.attrs ?? {})) initialValues[`a${field}`] = values;

  const initialRanges: FilterRanges = {};
  if (filters.priceFrom || filters.priceTo) initialRanges.price = { min: filters.priceFrom ?? "", max: filters.priceTo ?? "" };
  for (const [field, range] of Object.entries(filters.ranges ?? {})) initialRanges[`r${field}`] = { min: range.min ?? "", max: range.max ?? "" };
  return { initialValues, initialRanges, domesticProperty, domesticLocations, appliedLocations, appliedMetros, showMetro };
}

/** Count previews and navigation must use the same selection, preserving unrelated search parameters. */
export function listingFilterQuery(appliedFilters: SearchFilters, searchParams: string, bakuTitle: string,
  values: Record<string, string[]>, ranges: FilterRanges,
) {
  const sort = values.sort?.[0];
  const seller = values.seller?.[0];
  const next: SearchFilters = {
    sortBy: isSearchSort(sort) ? sort : undefined,
    sellerType: isSellerType(seller) ? seller : undefined,
    categoryId: values.category?.[0],
    priceFrom: normalizeSearchPrice(ranges.price?.min),
    priceTo: normalizeSearchPrice(ranges.price?.max),
  };

  // A category change replaces the old category's form fields.
  if (next.categoryId === appliedFilters.categoryId) {
    const audio = values.audioType?.filter(isAudioProductType);
    if (next.categoryId === AUDIO_VIDEO_CATEGORY && audio?.length) next.audioType = audio.length === 1 ? audio[0] : audio;
    const adTypes = AD_TYPE_VALUES.filter(type => values.adType?.includes(type));
    if (adTypes.length) next.adTypes = adTypes;
    next.attrs = {};
    next.ranges = {};
    for (const [key, selected] of Object.entries(values)) {
      const field = attributeFilterKey.exec(key)?.[1];
      if (field && selected.length) next.attrs[field] = selected;
    }
    // Changing price or location must not change a catalogue shortcut's title.
    const shortcut = appliedFilters.attrs?.dx_topic;
    if (appliedFilters.categoryId === OTHER_SERVICES_CATEGORY && shortcut?.length
      && next.attrs.srv_type?.join(",") === shortcut.join(",")) {
      next.attrs.dx_topic = shortcut;
      delete next.attrs.srv_type;
    }
    for (const [key, range] of Object.entries(ranges)) {
      const field = rangeFilterKey.exec(key)?.[1];
      const min = range.min.trim() || undefined;
      const max = range.max.trim() || undefined;
      if (field && (min || max)) next.ranges[field] = { min, max };
    }
  } else if (hasPostingTopics(Number(next.categoryId))) {
    next.attrs = { dx_topic: ["other"] };
  }

  const current = new URLSearchParams(searchParams);
  current.delete("page");
  current.delete("location");
  current.delete("metro");
  if (next.categoryId !== FOREIGN_PROPERTY_CATEGORY) {
    const locations = values.location ?? [];
    locations.forEach(location => current.append("location", location));
    if (!locations.length || locations.includes(bakuTitle)) {
      (values.metro ?? []).forEach(metro => current.append("metro", metro));
    }
  }
  clearIrrelevantFilters(next);
  return filtersToQuery(current, next);
}

/** Opening a subcategory should keep the visitor's general search, not the previous branch's attributes. */
export function subcategoryHref(href: string, current: URLSearchParams) {
  if (!href.startsWith("/full-search?")) return href;
  const next = new URLSearchParams(href.slice("/full-search?".length));
  const foreign = next.get("category") === FOREIGN_PROPERTY_CATEGORY;
  for (const key of ["title", "price_from", "price_to", "seller", "type", "sort", "location", "metro", "editSearch"]) {
    if (next.has(key) || (foreign && (key === "location" || key === "metro"))) continue;
    for (const value of current.getAll(key)) next.append(key, value);
  }
  return `/full-search?${next}`;
}
