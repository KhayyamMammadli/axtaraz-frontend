"use client";

import { discoveryFields } from "@/features/search/discovery-filters";
import { useRouter, useSearchParams } from "next/navigation";
import { SearchFilterBar, type FilterConfig, type FilterField, type FilterRanges } from "@/features/filters/search-filters";
import { useBusinessOptions } from "@/features/ownerships/use-business-options";
import { usePlaces } from "@/features/listings/use-places";
import type { SearchFacet, SearchFilters } from "@/features/search/api";
import { ageLimits, isCatalogAttribute } from "@/features/search/catalog-scope";
import type { CatalogFilter } from "@/features/search/catalog-filters";
import { SORTS, attributeFilterKey, filtersToQuery, isSearchSort, rangeFilterKey } from "@/features/search/filter-url";
import { AUDIO_PRODUCT_TYPES, AUDIO_VIDEO_CATEGORY, isAudioProductType, type AudioProductType } from "@/features/search/audio-product-types";
import { FOREIGN_PROPERTY_CATEGORY, isDomesticPropertyCategory, getPropertyFilterFields, getPropertyFilterLayout, isPropertyCategory, type PropertyFilterField } from "@/features/search/property-filter-fields";
import { isPropertyFloorRange } from "@/features/search/property-filter-values";
import {
  BAKU, PROPERTY_DISTRICT_FIELD, PROPERTY_LANDMARK_FIELD, PROPERTY_SETTLEMENT_FIELD, canonicalPropertyRegion,
  propertyDistrictRegions, propertyRegions, propertySettlementDistricts, propertySettlementRegions,
} from "@/features/search/property-geography";
import {
  PARTS_PRODUCT_FIELD, TRANSPORT_CARS_CATEGORY, TRANSPORT_MOTORCYCLES_CATEGORY, TRANSPORT_PARTS_CATEGORY,
  getTransportFilterFields, isTransportCategory, type TransportFilterField,
} from "@/features/search/transport-filter-fields";
import type { TransportFilterOptions, TransportOption } from "@/features/search/transport-filter-values";
import { isSellerType, SELLER_TYPES } from "@/features/search/seller-types";
import { normalizeSearchPrice } from "@/features/search/price-range";
import { ELECTRONICS_ROOT_CATEGORY, getElectronicsFilterFields, LAPTOP_CATEGORY, televisionFields, TV_CATEGORY, type ElectronicsFilterOptions } from "@/features/search/electronics-filters";
import { PHONE_CATEGORY } from "@/features/search/phone-specs";
import { getServiceFilterFields, isServiceCategory, SERVICE_TYPE_FIELD, type ServiceFilterOptions } from "@/features/search/service-filters";

const ALL = "Hamısı";
const RELEVANCE = "Uyğunluq";
const ALL_REGIONS = "Bütün Azərbaycan";
const propertyLocationDetails = [`a${PROPERTY_DISTRICT_FIELD}`, `a${PROPERTY_SETTLEMENT_FIELD}`, "metro", `a${PROPERTY_LANDMARK_FIELD}`];
const districtRegions = Object.fromEntries(Object.entries(propertyDistrictRegions).map(([id, region]) => [id, [region]]));
const settlementRegions = Object.fromEntries(Object.entries(propertySettlementRegions).map(([id, region]) => [id, [region]]));
const popularRegions = [BAKU, "Abşeron", "Sumqayıt", "Gəncə"];
const multiSelectCarFields = new Set<TransportFilterField["kind"]>(["make", "model", "condition", "body", "fuel", "transmission", "drive", "color"]);

function catalogControl(field: CatalogFilter): FilterField {
  const label = field.label;
  if (field.kind === "age") {
    return { key: `r${field.id}`, label, type: "range", options: [], integerRange: true,
      rangeMinimum: ageLimits.min, rangeMaximum: ageLimits.max,
      rangeHint: { min: String(ageLimits.min), max: String(ageLimits.max) } };
  }
  const key = `a${field.id}`;
  if (field.kind === "text") return { key, label, type: "text", options: [], toolbar: false };
  const choices = Object.keys(field.options);
  const binary = choices.length === 2 && choices.includes("0") && choices.includes("1");
  return {
    key, label, options: [ALL, ...choices], valueLabels: field.options,
    multiple: !binary, batchChoices: !binary, compactChoices: true,
    expandable: choices.length > 7, searchable: choices.length > 10,
  };
}

function facetField(facet: SearchFacet, selected: string[]): FilterField {
  if (facet.kind === "range") {
    return {
      key: `r${facet.id}`, label: facet.title, options: [], type: "range", toolbar: false,
      rangeHint: { min: facet.min?.toString(), max: facet.max?.toString() },
    };
  }

  const options = facet.kind === "boolean" ? facet.options?.slice(0, 1) ?? [] : facet.options ?? [];
  const values = [...new Set([...options.map(option => option.value), ...selected])];
  const valueLabels = Object.fromEntries(options.map(option => [option.value, option.label || option.value]));
  const yes = facet.kind === "boolean" ? options[0]?.value : undefined;
  if (yes !== undefined) valueLabels[yes] = "Bəli";

  const field: FilterField = { key: `a${facet.id}`, label: facet.title, options: [ALL, ...values], valueLabels, multiple: true };
  if (facet.kind === "color") return { ...field, type: "colors", swatches: options.map(option => option.value), toolbar: false };
  return { ...field, expandable: values.length > 8 };
}

function propertyField(field: PropertyFilterField, compactChoices: boolean): FilterField {
  if (field.options) {
    const geography = field.kind === "district" || field.kind === "settlement" || field.kind === "landmark";
    const options = Object.keys(field.options);
    return {
      key: `a${field.id}`, label: field.label, options: [ALL, ...options], valueLabels: field.options,
      description: field.kind === "transaction" ? "Bu seçim təklif və axtarış elanlarına tətbiq olunur." : undefined,
      multiple: geography || field.kind === "rooms" || field.kind === "floorPosition" || field.kind === "utilities",
      expandable: geography || field.kind === "rooms",
      searchable: geography,
      dependencies: field.kind === "district" ? [{ key: "location", choices: districtRegions, matchRequired: true }]
        : field.kind === "settlement" ? [
          { key: "location", choices: settlementRegions, matchRequired: true },
          { key: `a${PROPERTY_DISTRICT_FIELD}`, choices: propertySettlementDistricts, matchRequired: true },
        ] : field.kind === "landmark" ? [{ key: "location", choices: Object.fromEntries(options.map(option => [option, [BAKU]])) }] : undefined,
      visibleWhen: field.kind === "settlement" ? { key: "location" }
        : field.kind === "district" || field.kind === "landmark" ? { key: "location", value: BAKU }
        : field.requires && { key: `a${field.requires.id}`, value: field.requires.value },
      compactChoices,
      toolbar: !geography && field.kind !== "floorPosition",
      conflicts: field.kind === "floorPosition" ? { "only-last": ["not-last"], "not-last": ["only-last"] } : undefined,
    };
  }
  if (isPropertyFloorRange(field)) {
    return { key: `r${field.id}`, label: field.label, options: [], type: "range", integerRange: true, rangeMinimum: 1,
      rangeChoicesKey: field.kind === "floor" ? "afloor_position" : undefined };
  }
  return { key: `r${field.id}`, label: field.label, options: [], type: "range", rangeUnit: field.kind === "landArea" ? "sot" : "m²" };
}

function transportField(
  field: TransportFilterField, observed: readonly TransportOption[], selected: string[], categoryId?: string, makeId?: number,
): FilterField | undefined {
  const isCars = categoryId === TRANSPORT_CARS_CATEGORY;
  const toolbar = isCars ? ["make", "model", "year", "fuel", "transmission", "intent"].includes(field.kind) : field.tier !== "advanced";
  const multiple = field.kind === "fuel" || (isCars && multiSelectCarFields.has(field.kind));
  const modelRequiresMake = field.kind === "model" && (isCars || categoryId === TRANSPORT_MOTORCYCLES_CATEGORY);
  if (field.range) {
    const { unit, integer, minimum } = field.range;
    return { key: `r${field.id}`, label: field.label, options: [], type: "range", toolbar, rangeUnit: unit,
      integerRange: integer, rangeMinimum: minimum };
  }
  const valueLabels = { ...field.options, ...Object.fromEntries(observed.map(option => [option.value, option.label])) };
  const offered = observed.length ? observed.map(option => option.value) : Object.keys(field.options ?? {});
  const options = [...new Set([...offered, ...selected])];
  if (!options.length && !modelRequiresMake) return undefined;
  const dependency = field.kind === "model" && makeId !== undefined ? {
    key: `a${makeId}`,
    matchRequired: modelRequiresMake,
    choices: Object.fromEntries(observed.flatMap(option => option.makeValues?.length ? [[option.value, option.makeValues] as const] : [])),
  } : undefined;
  return {
    key: `a${field.id}`, label: field.label, options: [ALL, ...options], valueLabels,
    multiple, batchChoices: multiple,
    expandable: options.length > 7, searchable: (field.kind === "make" || field.kind === "model") && options.length > 16, toolbar, dependencies: dependency ? [dependency] : undefined,
    visibleWhen: modelRequiresMake && dependency ? { key: dependency.key }
      : field.requires && { key: `a${field.requires.id}`, value: field.requires.value },
    compactChoices: isCars || categoryId === TRANSPORT_PARTS_CATEGORY || field.kind === "intent",
  };
}

/** Static and dynamic listing filters. The URL keeps the applied selection for both text and photo search. */
export function ListingFilterBar({ resultCount = 0, catalogFields = [], facets = [], filters = {}, categoryTitle, audioTypes = [], transportOptions = {}, electronicsOptions = {}, serviceOptions = {}, previewAvailable = true }: {
  resultCount?: number;
  catalogFields?: CatalogFilter[];
  facets?: SearchFacet[];
  filters?: SearchFilters;
  categoryTitle?: string;
  audioTypes?: { value: AudioProductType; label: string; count: number }[];
  transportOptions?: TransportFilterOptions;
  electronicsOptions?: ElectronicsFilterOptions;
  serviceOptions?: ServiceFilterOptions;
  previewAvailable?: boolean;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const leafCategories = useBusinessOptions("product-categories");
  const topCategories = useBusinessOptions("categories");
  const domesticProperty = isDomesticPropertyCategory(filters.categoryId);
  const domesticLocations = filters.categoryId !== FOREIGN_PROPERTY_CATEGORY;
  const places = usePlaces("cities", domesticLocations);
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
  const bakuTitle = places.data.find(place => place.id === 1)?.title ?? "Bakı";
  const showMetro = domesticProperty || appliedMetros.length > 0;
  const stations = usePlaces("subways/1", showMetro);
  // Keep a selected top-level or not-yet-loaded category in the controls.
  const selectedTop = leafCategories.options.some(option => option.value === filters.categoryId)
    ? [] : topCategories.options.filter(option => option.value === filters.categoryId);
  const categoryOptions = [...selectedTop, ...leafCategories.options];
  const categoryIds = categoryOptions.map(option => option.value);
  const categoryLabels = Object.fromEntries(categoryOptions.map(option => [option.value, option.label]));
  if (filters.categoryId && !categoryIds.includes(filters.categoryId)) {
    categoryIds.unshift(filters.categoryId);
    categoryLabels[filters.categoryId] = `#${filters.categoryId}`;
  }
  if (filters.categoryId && categoryTitle) categoryLabels[filters.categoryId] = categoryTitle;

  const nativeAudioFacet = facets.find(facet => filters.categoryId === AUDIO_VIDEO_CATEGORY && facet.id === 45 && facet.options?.length);
  const inferredAudioTypes = [...new Set([
    ...audioTypes.map(option => option.value),
    ...[filters.audioType].filter(isAudioProductType),
  ])];
  const audioTypeKey = nativeAudioFacet && !filters.audioType ? `a${nativeAudioFacet.id}` : inferredAudioTypes.length ? "audioType" : undefined;
  const propertyFields = getPropertyFilterFields(filters.categoryId);
  const propertyLayout = getPropertyFilterLayout(filters.categoryId);
  const transaction = propertyFields.find(field => field.kind === "transaction");
  const transactionKey = transaction && `a${transaction.id}`;
  const isCars = filters.categoryId === TRANSPORT_CARS_CATEGORY;
  const isMotorcycles = filters.categoryId === TRANSPORT_MOTORCYCLES_CATEGORY;
  const isParts = filters.categoryId === TRANSPORT_PARTS_CATEGORY;
  const transportCategory = isTransportCategory(filters.categoryId);
  const propertyCategory = isPropertyCategory(filters.categoryId);
  const serviceCategory = isServiceCategory(filters.categoryId);
  const electronicsFields = getElectronicsFilterFields(filters.categoryId);
  const isLaptop = filters.categoryId === LAPTOP_CATEGORY;
  const isPhone = filters.categoryId === PHONE_CATEGORY;
  const electronicsCategory = filters.categoryId === ELECTRONICS_ROOT_CATEGORY || electronicsFields.length > 0;
  const groupedLayout = Boolean(filters.categoryId);
  const partsQuick = [`a${PARTS_PRODUCT_FIELD}`, "price", "atire_size", "arim_diameter", "atire_season", "location"];
  const transportFields = getTransportFilterFields(filters.categoryId);
  const transportMake = transportFields.find(field => field.kind === "make");
  const transportControls = transportFields.flatMap(field => {
    const control = transportField(
      field, transportOptions[field.id] ?? [], filters.attrs?.[field.id] ?? [], filters.categoryId,
      typeof transportMake?.id === "number" ? transportMake.id : undefined,
    );
    return control ? [{ field, control }] : [];
  });
  const transportProductType = transportControls.find(({ field }) => field.kind === (isMotorcycles ? "make" : "model"));
  const transportPriority = transportControls.find(({ field }) => field.kind === "make" || field.kind === "category");
  const electronicsControls = electronicsFields.flatMap(field => {
    const observed = electronicsOptions[field.id] ?? [];
    const selected = filters.attrs?.[field.id] ?? [];
    const options = [...new Set([...observed.map(option => option.value), ...selected])];
    if (!options.length) return [];
    const control: FilterField = {
      key: `a${field.id}`, label: field.label, options: [ALL, ...options], compactChoices: true,
      valueLabels: Object.fromEntries(observed.map(option => [option.value, option.label])),
      toolbar: !field.advanced, searchable: field.id === "el_brand" && options.length > 12,
      expandable: options.length > 7, multiple: !field.choices && field.id !== "el_brand" && field.id !== "el_type",
    };
    if (field.id === "el_model") {
      control.visibleWhen = { key: "ael_brand" };
      control.dependencies = [{
        key: "ael_brand", matchRequired: true,
        choices: Object.fromEntries(observed.map(option => [option.value, option.brandValues ?? []])),
      }];
    }
    if (filters.categoryId === TV_CATEGORY && televisionFields.has(field.id)) {
      control.visibleWhen = { key: "ael_type", value: "televizorlar", allowEmpty: true };
    }
    return [control];
  });
  const serviceFields = getServiceFilterFields(filters.categoryId);
  const serviceControls: FilterField[] = serviceFields.flatMap(field => {
    const observed = serviceOptions[field.id] ?? [];
    const selected = filters.attrs?.[field.id] ?? [];
    const options = [...new Set([...observed.map(option => option.value), ...selected])];
    if (!options.length) return [];
    return [{
      key: `a${field.id}`, label: field.label, options: [ALL, ...options],
      valueLabels: Object.fromEntries(observed.map(option => [option.value, option.label])),
      toolbar: !field.advanced, compactChoices: true, multiple: true,
      expandable: options.length > 7, searchable: options.length > 12,
    }];
  });
  const serviceTypeKey = serviceControls.find(control => control.key === `a${SERVICE_TYPE_FIELD}`)?.key;
  const replacedNativeKeys = new Set(electronicsFields.filter(field => electronicsOptions[field.id]?.length).map(field => field.native));
  if (serviceCategory) {
    // The service index also includes legacy color and operating-system data with no service form field.
    replacedNativeKeys.add(1).add(2);
    for (const field of serviceFields) {
      if (field.native && serviceOptions[field.id]?.length) replacedNativeKeys.add(field.native);
    }
  }
  // Prefer indexed controls when available, without losing a selection made before re-indexing.
  const catalogControls = catalogFields.flatMap(field => {
    if (field.native !== undefined) {
      const indexed = facets.find(facet => facet.id === field.native && (facet.kind === "range" || facet.options?.length));
      if (indexed && !filters.attrs?.[field.id]?.length && !filters.ranges?.[field.id]) return [];
      replacedNativeKeys.add(field.native);
    }
    return [catalogControl(field)];
  });
  const nativeFacets = facets.filter(facet => !replacedNativeKeys.has(facet.id) || filters.attrs?.[facet.id]?.length);

  const sortField: FilterField = { key: "sort", label: "Çeşidlə", icon: "sort", options: [RELEVANCE, ...Object.keys(SORTS)], valueLabels: SORTS, allOption: RELEVANCE };
  const discoveryControls: FilterField[] = discoveryFields(filters.categoryId)
    .filter(field => filters.categoryId || filters.attrs?.[`dx_${field.id}`]?.length)
    .map((field): FilterField => {
      const common = { label: field.label, toolbar: !!field.primary };
      if (field.measure) return { ...common, type: "range", key: `rdx_${field.id}`, options: [],
        rangeUnit: field.unit, integerRange: field.integer };
      const entries = Object.entries(field.choices ?? {});
      return { ...common, key: `adx_${field.id}`, options: [ALL, ...entries.map(([key]) => key)],
        valueLabels: Object.fromEntries(entries.map(([key, [label]]) => [key, label])),
        multiple: true, batchChoices: true, compactChoices: true, expandable: entries.length > 6, searchable: entries.length > 8 };
    });
  const fields: FilterField[] = [
    sortField,
    {
      key: "category", label: "Kateqoriya", icon: "category", expandable: true, options: [ALL, ...categoryIds], valueLabels: categoryLabels,
      toolbar: !groupedLayout,
      status: leafCategories.loading ? "Kateqoriyalar yüklənir…" : leafCategories.error || undefined,
      retry: leafCategories.error ? leafCategories.retry : undefined,
    },
    { key: "price", label: "Qiymət", options: [], type: "price", toolbar: false },
    ...propertyFields.map(field => propertyField(field, Boolean(propertyLayout))),
    ...transportControls.map(({ control }) => control),
    ...electronicsControls,
    ...serviceControls,
    ...catalogControls,
    ...discoveryControls,
    ...(!propertyCategory && !transportCategory ? nativeFacets.map(facet => facetField(facet, filters.attrs?.[facet.id] ?? [])) : []),
    { key: "seller", label: "Satıcı növü", options: [ALL, ...Object.keys(SELLER_TYPES)], valueLabels: SELLER_TYPES, toolbar: !isCars, compactChoices: isCars },
  ];
  if (audioTypeKey === "audioType") {
    fields.push({ key: "audioType", label: "Məhsul kateqoriyası", options: [ALL, ...inferredAudioTypes], valueLabels: AUDIO_PRODUCT_TYPES, compactChoices: true });
  } else if (nativeAudioFacet) {
    const type = fields.find(field => field.key === audioTypeKey);
    if (type) type.label = "Məhsul kateqoriyası";
  }
  const placeNames = places.data.map(place => place.title);
  const regions = domesticProperty
    ? [...new Set([...popularRegions, ...[...appliedLocations, ...propertyRegions, ...placeNames.map(canonicalPropertyRegion)]
      .sort((first, second) => first.localeCompare(second, "az"))])]
    : [...new Set([...appliedLocations, ...placeNames])];

  if (domesticLocations) fields.push({
    key: "location", label: domesticProperty ? "Yerləşmə" : "Bölgələr",
    options: [domesticProperty ? ALL_REGIONS : ALL, ...regions],
    allOption: domesticProperty ? ALL_REGIONS : undefined,
    icon: domesticProperty ? "location" : undefined,
    expandable: true, multiple: !domesticProperty, compactChoices: groupedLayout, searchable: groupedLayout,
    status: !domesticProperty ? places.loading ? "Bölgələr yüklənir…" : places.error || undefined : undefined,
    retry: !domesticProperty && places.error ? places.retry : undefined,
  });

  if (showMetro) {
    const options = [...new Set([...appliedMetros, ...stations.data.map(station => station.title)])];
    fields.push({
      key: "metro", label: "Metro", toolbar: !domesticProperty, options: [ALL, ...options], expandable: true, multiple: true,
      searchable: Boolean(propertyLayout), compactChoices: Boolean(propertyLayout),
      dependencies: [{ key: "location", choices: Object.fromEntries(options.map(option => [option, [bakuTitle]])) }],
      visibleWhen: { key: "location", value: bakuTitle, allowEmpty: !domesticProperty },
      status: stations.loading ? "Metrolar yüklənir…" : stations.error || undefined,
      retry: stations.error ? stations.retry : undefined,
    });
  }

  // An applied filter can still be removed when its facet is omitted from the current results.
  const fieldKeys = new Set(fields.map(field => field.key));
  for (const [id, selected] of Object.entries(filters.attrs ?? {})) {
    if (selected.length && !fieldKeys.has(`a${id}`)) {
      fields.push({ key: `a${id}`, label: isCatalogAttribute(id) ? "Əvvəlki seçim" : `Filtr #${id}`, options: [ALL, ...selected], multiple: true });
    }
  }
  for (const id of Object.keys(filters.ranges ?? {})) {
    if (!fieldKeys.has(`r${id}`)) {
      fields.push({ key: `r${id}`, label: isCatalogAttribute(id) ? "Əvvəlki seçim" : `Filtr #${id}`, options: [], type: "range", toolbar: false });
    }
  }
  let drawerFields: FilterField[] | undefined;
  let advancedDrawer: FilterConfig["advancedDrawer"];
  let toolbarOrder: readonly string[] | undefined;
  if (groupedLayout) {
    const keys = new Map(transportControls.map(({ field, control }) => [field.kind, control.key]));
    const categoryKey = keys.get("category");
    const transportIntent = keys.get("intent");
    const make = keys.get("make"), model = keys.get("model"), year = keys.get("year"), condition = keys.get("condition");
    const common = ["price", "location", "seller"];
    const fuel = keys.get("fuel"), transmission = keys.get("transmission");
    const vehicleQuick = isCars ? [make, model, "price", fuel, transmission, year, "location", transportIntent]
      : [categoryKey, make, model, transportIntent, "price", year, "location"];
    let primaryKeys: readonly (string | undefined)[] = common;
    if (propertyLayout) {
      primaryKeys = propertyLayout.primary;
      toolbarOrder = propertyLayout.quick;
    } else if (isParts) {
      primaryKeys = [`a${PARTS_PRODUCT_FIELD}`, "price", "atire_size", "atire_width", "atire_profile", "arim_diameter", "atire_season", "location", condition, transportIntent];
      toolbarOrder = partsQuick;
    } else if (transportCategory) {
      primaryKeys = [categoryKey, keys.get("truckBody"), make, model, "price",
        isCars ? fuel : undefined, isCars ? transmission : undefined, year, "location", condition, transportIntent,
        keys.get("vesselLength"), keys.get("seatCount"), keys.get("workHours"), "seller"];
      toolbarOrder = vehicleQuick.filter((key): key is string => key !== undefined);
    } else if (electronicsCategory) {
      const primaryDeviceControls = electronicsControls.filter(control => control.toolbar).map(control => control.key);
      primaryKeys = isPhone
        ? [...primaryDeviceControls, "price", "location", "seller"]
        : [audioTypeKey ?? "ael_type", "price", ...primaryDeviceControls.filter(key => key !== "ael_type"), "location", "seller"];
      toolbarOrder = isLaptop
        ? ["price", "ael_brand", "ael_cpu", "ael_gpu", "ael_screen", "ael_ram", "ael_storage", "location"]
        : primaryKeys.filter((key): key is string => key != null && key !== "seller");
    } else if (catalogControls.length) {
      const choices = catalogControls.filter(field => field.type !== "text").map(field => field.key);
      const quick = [...choices, ...nativeFacets.map(facet => `${facet.kind === "range" ? "r" : "a"}${facet.id}`)];
      const [first, ...rest] = quick;
      primaryKeys = [first, "price", "location", ...rest.slice(0, 3), "seller"];
      toolbarOrder = primaryKeys.filter((key): key is string => !!key && key !== "seller");
    } else if (serviceCategory) {
      const serviceKeys = serviceControls.filter(control => control.toolbar).map(control => control.key);
      const nativeKeys = nativeFacets.slice(0, 4).map(facet => `${facet.kind === "range" ? "r" : "a"}${facet.id}`);
      primaryKeys = [...(serviceTypeKey ? [serviceTypeKey] : []), "price", "location",
        ...serviceKeys.filter(key => key !== serviceTypeKey), ...nativeKeys, "seller"];
      toolbarOrder = primaryKeys.filter((key): key is string => key !== undefined && key !== "seller");
    } else {
      const categoryFilters = nativeFacets.slice(0, 4).map(facet => `${facet.kind === "range" ? "r" : "a"}${facet.id}`);
      primaryKeys = ["price", "location", ...categoryFilters, "seller"];
      toolbarOrder = primaryKeys.filter((key): key is string => key !== undefined && key !== "seller");
    }
    const quick = discoveryControls.filter(field => field.toolbar).map(field => field.key);
    if (quick.length) {
      primaryKeys = [...primaryKeys.slice(0, 1), ...quick, ...primaryKeys.slice(1)];
      toolbarOrder = [...(toolbarOrder ?? []), ...quick];
    }
    const byKey = new Map(fields.map(field => [field.key, field]));
    const primaryFields = primaryKeys.flatMap(key => {
      const field = key === undefined ? undefined : byKey.get(key);
      return field ? [field] : [];
    });
    const advancedFields = fields.filter(field =>
      !primaryKeys.includes(field.key) && field !== sortField && field.key !== "category");
    drawerFields = [...primaryFields, ...advancedFields];
    advancedDrawer = { label: isCars || isLaptop ? "Texniki filtrlər" : "Əlavə filtrlər", keys: new Set(advancedFields.map(field => field.key)) };
  }
  const config: FilterConfig = {
    fields,
    drawerFields,
    advancedDrawer,
    locationGroup: domesticProperty ? { details: propertyLocationDetails } : undefined,
    mobileListings: {
      productTypeKey: audioTypeKey ?? (isCars ? undefined : transportProductType?.control.key),
      priorityFieldKey: transactionKey ?? transportPriority?.control.key ?? serviceTypeKey ?? (electronicsCategory ? audioTypeKey ?? "ael_type" : undefined),
      scopeKey: filters.categoryId ? "category" : undefined,
      sortInResults: groupedLayout,
      toolbarOrder,
    },
  };

  const initialValues: Record<string, string[]> = {};
  if (filters.sortBy) initialValues.sort = [filters.sortBy];
  if (filters.categoryId) initialValues.category = [filters.categoryId];
  if (filters.audioType) initialValues.audioType = [filters.audioType];
  if (filters.sellerType) initialValues.seller = [filters.sellerType];
  if (appliedLocations.length) initialValues.location = appliedLocations;
  if (appliedMetros.length && (!domesticProperty || appliedLocations.includes(BAKU))) initialValues.metro = appliedMetros;
  for (const [field, values] of Object.entries(filters.attrs ?? {})) initialValues[`a${field}`] = values;

  const initialRanges: FilterRanges = {};
  if (filters.priceFrom || filters.priceTo) initialRanges.price = { min: filters.priceFrom ?? "", max: filters.priceTo ?? "" };
  for (const [field, range] of Object.entries(filters.ranges ?? {})) initialRanges[`r${field}`] = { min: range.min ?? "", max: range.max ?? "" };

  function filterQuery(values: Record<string, string[]>, ranges: FilterRanges) {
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
    if (next.categoryId === filters.categoryId) {
      if (next.categoryId === AUDIO_VIDEO_CATEGORY && isAudioProductType(values.audioType?.[0])) next.audioType = values.audioType[0];
      next.attrs = {};
      next.ranges = {};
      for (const [key, selected] of Object.entries(values)) {
        const field = attributeFilterKey.exec(key)?.[1];
        if (field && selected.length) next.attrs[field] = selected;
      }
      for (const [key, range] of Object.entries(ranges)) {
        const field = rangeFilterKey.exec(key)?.[1];
        const min = range.min.trim() || undefined;
        const max = range.max.trim() || undefined;
        if (field && (min || max)) next.ranges[field] = { min, max };
      }
    }

    const current = new URLSearchParams(searchParams.toString());
    current.delete("location");
    current.delete("metro");
    if (next.categoryId !== FOREIGN_PROPERTY_CATEGORY) {
      const locations = values.location ?? [];
      locations.forEach(location => current.append("location", location));
      if (!locations.length || locations.includes(bakuTitle)) {
        (values.metro ?? []).forEach(metro => current.append("metro", metro));
      }
    }
    return filtersToQuery(current, next);
  }

  function apply(values: Record<string, string[]>, ranges: FilterRanges) {
    const query = filterQuery(values, ranges);
    if (query !== searchParams.toString()) router.push(query ? `/full-search?${query}` : "/full-search", { scroll: false });
  }

  async function getPreviewCount(values: Record<string, string[]>, ranges: FilterRanges, signal: AbortSignal) {
    const response = await fetch(`/api/search/result-count?${filterQuery(values, ranges)}`, { signal, cache: "no-store" });
    if (!response.ok) throw new Error("Nəticə sayı yüklənmədi.");
    const payload = await response.json();
    if (!Number.isSafeInteger(payload.count) || payload.count < 0) throw new Error("Nəticə sayı düzgün deyil.");
    return payload.count as number;
  }

  return <SearchFilterBar key={`${searchParams.toString()}|${facets.map(facet => facet.id).join(",")}`}
    resultCount={resultCount} config={config} showDesktopCount={groupedLayout && previewAvailable}
    initialValues={initialValues} initialRanges={initialRanges} onApply={apply}
    priceFormParams={[...searchParams.entries()].filter(([key]) => key !== "price_from" && key !== "price_to")}
    getPreviewCount={previewAvailable ? getPreviewCount : undefined}/>;
}
