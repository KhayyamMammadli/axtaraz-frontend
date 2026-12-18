import { AD_TYPE_VALUES } from "@/features/listings/ad-types";
import { filterRequirement } from "@/features/search/filter-relevance";
import type { FilterConfig, FilterField } from "@/features/filters/filter-panel";
import { orderedDrawerFields } from "@/features/filters/filter-selection";
import type { useBusinessOptions } from "@/features/ownerships/use-business-options";
import type { usePlaces } from "@/features/listings/use-places";
import type { SearchFacet, SearchFilters } from "@/features/search/api";
import { DATING_CATEGORY, datingPrimaryFields, isCatalogAttribute } from "@/features/search/catalog-scope";
import { DATE_SORTS, SORTS } from "@/features/search/filter-url";
import { AUDIO_PRODUCT_TYPES, AUDIO_VIDEO_CATEGORY } from "@/features/search/audio-product-types";
import { APARTMENTS_CATEGORY, getPropertyFilterFields, getPropertyFilterLayout, isPropertyCategory } from "@/features/search/property-filter-fields";
import { BAKU, PROPERTY_DISTRICT_FIELD, PROPERTY_LANDMARK_FIELD, PROPERTY_SETTLEMENT_FIELD, canonicalPropertyRegion, propertyRegions } from "@/features/search/property-geography";
import { PARTS_PRODUCT_FIELD, TRANSPORT_CARS_CATEGORY, TRANSPORT_MOTORCYCLES_CATEGORY, TRANSPORT_PARTS_CATEGORY, isTransportCategory } from "@/features/search/transport-filter-fields";
import { SELLER_TYPES } from "@/features/search/seller-types";
import { isJobCategory } from "@/features/search/price-range";
import { ELECTRONICS_ROOT_CATEGORY, LAPTOP_CATEGORY } from "@/features/search/electronics-filters";
import { PHONE_CATEGORY } from "@/features/search/phone-specs";
import { SERVICE_TYPE_FIELD } from "@/features/search/service-filters";
import { ALL, facetField, propertyField, listingFilterFields, type ListingFilterSources } from "./listing-filter-fields";
import type { listingFilterSelection } from "./listing-filter-url";

const RELEVANCE = "Uyğunluq";
const ALL_REGIONS = "Bütün Azərbaycan";
const propertyLocationDetails = [`a${PROPERTY_DISTRICT_FIELD}`, `a${PROPERTY_SETTLEMENT_FIELD}`, "metro", `a${PROPERTY_LANDMARK_FIELD}`];
const popularRegions = [BAKU, "Abşeron", "Sumqayıt", "Gəncə"];
const adTypeLabels = { offer: "Təklif edilir", wanted: "Axtarılır", lost: "İtkin" };

type FilterContext = {
  filters: SearchFilters;
  facets: SearchFacet[];
  sources: ListingFilterSources;
  categoryTitle?: string;
  leafCategories: ReturnType<typeof useBusinessOptions>;
  topCategories: ReturnType<typeof useBusinessOptions>;
  places: ReturnType<typeof usePlaces>;
  stations: ReturnType<typeof usePlaces>;
  selection: ReturnType<typeof listingFilterSelection>;
  bakuTitle: string;
};

export function listingFilterConfig({
  filters, facets, sources, categoryTitle, leafCategories, topCategories, places, stations, selection, bakuTitle,
}: FilterContext): FilterConfig {
  const { domesticProperty, domesticLocations, appliedLocations, appliedMetros, showMetro } = selection;
  const controls = listingFilterFields(filters, facets, sources);
  const { nativeAudioFacet, inferredAudioTypes, audioTypeKey, transportControls, electronicsControls, serviceControls,
    catalogControls, nativeFacets, discoveryControls } = controls;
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

  const category = listingCategory(filters.categoryId);
  const { propertyFields, propertyLayout, isCars, transportCategory, propertyCategory, groupedLayout, jobs, dating } = category;
  const sortLabels = dating ? DATE_SORTS : jobs ? { ...SORTS, cheap: "Ən aşağı maaş", expensive: "Ən yüksək maaş" } : SORTS;
  const sortField: FilterField = { key: "sort", label: "Çeşidlə", icon: "sort", options: [RELEVANCE, ...Object.keys(sortLabels)], valueLabels: sortLabels, allOption: RELEVANCE };
  const fields: FilterField[] = [
    sortField,
    {
      key: "category", label: "Kateqoriya", icon: "category", expandable: true, searchable: true, options: [ALL, ...categoryIds], valueLabels: categoryLabels,
      toolbar: !groupedLayout,
      status: leafCategories.loading ? "Kateqoriyalar yüklənir…" : leafCategories.error || undefined,
      retry: leafCategories.error ? leafCategories.retry : undefined,
    },
    ...(!dating ? [{ key: "price", label: jobs ? "Maaş" : "Qiymət", options: [], type: "price" as const, toolbar: false }] : []),
    ...propertyFields.filter(field => field.kind !== "intent" || !filters.adTypes).map(field => propertyField(field, Boolean(propertyLayout))),
    ...transportControls.map(({ control }) => control),
    ...electronicsControls,
    ...serviceControls,
    ...catalogControls,
    ...discoveryControls,
    ...(!propertyCategory && !transportCategory ? nativeFacets.map(facet => facetField(facet, filters.attrs?.[facet.id] ?? [])) : []),
    { key: "seller", label: "Satıcı növü", options: [ALL, ...Object.keys(SELLER_TYPES)], valueLabels: SELLER_TYPES, toolbar: !isCars, compactChoices: isCars },
  ];
  if ((!propertyCategory && !transportCategory) || filters.adTypes) {
    fields.push({ key: "adType", label: "Elan növü", options: [ALL, ...AD_TYPE_VALUES], valueLabels: adTypeLabels, compactChoices: true, multiple: true, batchChoices: true });
  }
  if (audioTypeKey === "audioType") {
    fields.push({ key: "audioType", label: "Məhsul kateqoriyası", options: [ALL, ...inferredAudioTypes], valueLabels: AUDIO_PRODUCT_TYPES,
      compactChoices: true, multiple: true, batchChoices: true });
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
    expandable: true, multiple: !domesticProperty, compactChoices: groupedLayout, searchable: true,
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
  const availableKeys = fields.map(field => field.key);
  for (const field of fields) {
    const requirement = filterRequirement(filters.categoryId, field.key, availableKeys);
    if (!requirement) continue;
    const { key, values, choices } = requirement;
    const parentSelected = key === "audioType" ? filters.audioType : filters.attrs?.[key.slice(1)]?.length;
    const applied = field.type === "range" ? filters.ranges?.[field.key.slice(1)] : filters.attrs?.[field.key.slice(1)]?.length;
    field.visibleWhen = { key, values, allowEmpty: requirement.allowEmpty, preserveOrphan: !parentSelected && Boolean(applied) };
    if (choices) field.dependencies = [...(field.dependencies ?? []), { key, choices }];
  }

  return listingFilterLayout(fields, filters, controls, category, domesticProperty);
}

function listingCategory(categoryId?: string) {
  const propertyFields = getPropertyFilterFields(categoryId);
  const propertyLayout = getPropertyFilterLayout(categoryId);
  const isCars = categoryId === TRANSPORT_CARS_CATEGORY;
  const transportCategory = isTransportCategory(categoryId);
  const propertyCategory = isPropertyCategory(categoryId);
  const groupedLayout = Boolean(categoryId);
  const jobs = isJobCategory(categoryId);
  const dating = categoryId === DATING_CATEGORY;
  return { propertyFields, propertyLayout, isCars, transportCategory, propertyCategory, groupedLayout, jobs, dating };
}

function listingFilterLayout(fields: FilterField[], filters: SearchFilters,
  controls: ReturnType<typeof listingFilterFields>, category: ReturnType<typeof listingCategory>, domesticProperty: boolean,
): FilterConfig {
  const { propertyFields, propertyLayout, isCars, transportCategory, groupedLayout, jobs, dating } = category;
  const { transportControls, electronicsControls, hasElectronicsFields, serviceControls, serviceCategory,
    audioTypeKey, catalogControls, nativeFacets, discoveryControls } = controls;
  const availableKeys = fields.map(field => field.key);
  const transaction = propertyFields.find(field => field.kind === "transaction");
  const transactionKey = transaction && `a${transaction.id}`;
  const isMotorcycles = filters.categoryId === TRANSPORT_MOTORCYCLES_CATEGORY;
  const isParts = filters.categoryId === TRANSPORT_PARTS_CATEGORY;
  const isLaptop = filters.categoryId === LAPTOP_CATEGORY;
  const isPhone = filters.categoryId === PHONE_CATEGORY;
  const electronicsCategory = filters.categoryId === ELECTRONICS_ROOT_CATEGORY || hasElectronicsFields;
  const partsQuick = [`a${PARTS_PRODUCT_FIELD}`, "price", "atire_size", "arim_diameter", "atire_season", "location"];
  const transportProductType = transportControls.find(({ field }) => field.kind === (isMotorcycles ? "make" : "model"));
  const transportPriority = transportControls.find(({ field }) => field.kind === "make" || field.kind === "category");
  const serviceTypeKey = serviceControls.find(control => control.key === `a${SERVICE_TYPE_FIELD}`)?.key;
  let drawerFields: FilterField[] | undefined;
  let advancedDrawer: FilterConfig["advancedDrawer"];
  let toolbarOrder: readonly string[] | undefined;
  if (groupedLayout) {
    const keys = new Map(transportControls.map(({ field, control }) => [field.kind, control.key]));
    const categoryKey = keys.get("category");
    const transportIntent = keys.get("intent");
    const make = keys.get("make"), model = keys.get("model"), year = keys.get("year"), condition = keys.get("condition");
    const fuel = keys.get("fuel"), transmission = keys.get("transmission");
    const mileage = keys.get("mileage");
    const vehicleQuick = isCars ? [make, model, "price", year, mileage, fuel, transmission, "location", transportIntent]
      : [categoryKey, make, model, transportIntent, "price", year, "location"];
    let primaryKeys: readonly (string | undefined)[];
    const nativeKeys = nativeFacets.map(facet => `${facet.kind === "range" ? "r" : "a"}${facet.id}`);
    if (propertyLayout) {
      primaryKeys = propertyLayout.primary;
      toolbarOrder = propertyLayout.quick;
    } else if (isParts) {
      primaryKeys = [`a${PARTS_PRODUCT_FIELD}`, "price", "atire_size", "atire_width", "atire_profile", "arim_diameter", "atire_season", "location", condition, transportIntent];
      toolbarOrder = partsQuick;
    } else if (transportCategory) {
      primaryKeys = isCars ? [make, model, "price", year, mileage, "location"]
        : [categoryKey, keys.get("truckBody"), make, model, "price", year, mileage, "location",
          condition, transportIntent, keys.get("vesselLength"), keys.get("seatCount"), keys.get("workHours"), "seller"];
      toolbarOrder = vehicleQuick.filter((key): key is string => key !== undefined);
    } else if (electronicsCategory) {
      const primaryDeviceControls = electronicsControls.filter(control => control.toolbar).map(control => control.key);
      primaryKeys = isPhone
        ? ["ael_brand", "ael_model", "price", "ael_storage", "ael_ram", "ael_condition", "location"]
        : isLaptop
          ? ["ael_brand", "price", "ael_cpu", "ael_ram", "ael_storage", "ael_gpu", "ael_screen", "location"]
          : [audioTypeKey ?? "ael_type", "price", ...primaryDeviceControls.filter(key => key !== "ael_type"), "location", "seller"];
      if (filters.categoryId === AUDIO_VIDEO_CATEGORY) {
        const selected = [filters.audioType ?? []].flat();
        const focus = selected.includes("speakers") ? ["rdx_audio_power", "adx_protection", "ael_connection"] : ["ael_connection", "a47", "adx_wireless"];
        primaryKeys = [...new Set([primaryKeys[0], ...focus, ...primaryKeys.slice(1)])];
      }
      toolbarOrder = primaryKeys.filter((key): key is string => key != null && key !== "seller");
    } else if (jobs && filters.categoryId !== "18") {
      // The form and search index can expose the same field under different keys.
      const jobKey = (id: number) => catalogControls.find(field => field.key === `aform_${id}`)?.key ?? `a${id}`;
      const [industry, schedule, experience] = filters.categoryId === "165" ? [137, 140, 141] : [145, 146, 147];
      primaryKeys = [jobKey(industry), "price", "location", jobKey(schedule), jobKey(experience), jobKey(144)];
      toolbarOrder = primaryKeys.filter((key): key is string => !!key);
    } else if (dating) {
      toolbarOrder = datingPrimaryFields(availableKeys);
      primaryKeys = toolbarOrder;
    } else if (catalogControls.length) {
      const choices = catalogControls.filter(field => field.type !== "text").map(field => field.key);
      const quick = [...choices, ...nativeKeys];
      const [first, ...rest] = quick;
      primaryKeys = [first, "price", "location", ...rest.slice(0, 3), "seller"];
      toolbarOrder = primaryKeys.filter((key): key is string => !!key && key !== "seller");
    } else if (serviceCategory) {
      const serviceKeys = serviceControls.filter(control => control.toolbar).map(control => control.key);
      primaryKeys = [...(serviceTypeKey ? [serviceTypeKey] : []), "price", "location",
        ...serviceKeys.filter(key => key !== serviceTypeKey), ...nativeKeys.slice(0, 4), "seller"];
      toolbarOrder = primaryKeys.filter((key): key is string => key !== undefined && key !== "seller");
    } else {
      primaryKeys = ["price", "location", ...nativeKeys.slice(0, 4), "seller"];
      toolbarOrder = primaryKeys.filter((key): key is string => key !== undefined && key !== "seller");
    }
    const quick = discoveryControls.filter(field => field.toolbar).map(field => field.key);
    if (quick.length) {
      const insertAt = filters.categoryId === APARTMENTS_CATEGORY ? 2 : 1;
      primaryKeys = [...primaryKeys.slice(0, insertAt), ...quick, ...primaryKeys.slice(insertAt)];
      toolbarOrder = [...(toolbarOrder ?? []), ...quick];
    }
    if (toolbarOrder) toolbarOrder = [...new Set(toolbarOrder)];
    if (propertyLayout) {
      // Keep transaction and intent first, without losing price and location to specialty fields.
      const essential = primaryKeys.filter(key => key && ["aproperty_intent", transactionKey, "price", "location"].includes(key));
      primaryKeys = [...new Set([...essential, ...primaryKeys])];
    }
    const ordered = orderedDrawerFields(fields, primaryKeys, 4);
    drawerFields = ordered.fields;
    advancedDrawer = { label: isCars || isLaptop ? "Texniki filtrlər" : "Əlavə filtrlər", keys: ordered.secondary };
  }
  return {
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
}
