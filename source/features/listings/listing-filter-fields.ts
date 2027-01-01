import { filterRequirement } from "@/features/search/filter-relevance";
import { discoveryFields } from "@/features/search/discovery-filters";
import type { FilterField } from "@/features/filters/filter-panel";
import { distinguishColorFacets } from "@/features/filters/filter-selection";
import type { SearchFacet, SearchFilters } from "@/features/search/api";
import { ageLimits, hasCatalogField, supportsIndexedFacet } from "@/features/search/catalog-scope";
import type { CatalogFilter } from "@/features/search/catalog-filters";
import { AUDIO_PRODUCT_TYPE_FIELD, AUDIO_VIDEO_CATEGORY, isAudioProductType, type AudioProductType } from "@/features/search/audio-product-types";
import { APARTMENTS_CATEGORY, APARTMENT_RENT_OPTION, APARTMENT_TRANSACTION_FIELD, type PropertyFilterField } from "@/features/search/property-filter-fields";
import { isPropertyFloorRange } from "@/features/search/property-filter-values";
import { BAKU, PROPERTY_DISTRICT_FIELD, propertyDistrictRegions, propertySettlementDistricts, propertySettlementRegions } from "@/features/search/property-geography";
import { TRANSPORT_CARS_CATEGORY, TRANSPORT_MOTORCYCLES_CATEGORY, TRANSPORT_PARTS_CATEGORY, getTransportFilterFields, type TransportFilterField } from "@/features/search/transport-filter-fields";
import type { TransportFilterOptions, TransportOption } from "@/features/search/transport-filter-values";
import { getElectronicsFilterFields, televisionFields, TV_CATEGORY, type ElectronicsFilterOptions } from "@/features/search/electronics-filters";
import { PHONE_CATEGORY } from "@/features/search/phone-specs";
import { serviceChoices, getServiceFilterFields, isServiceCategory, OTHER_SERVICES_CATEGORY, type ServiceFilterOptions } from "@/features/search/service-filters";

export const ALL = "Hamısı";
const districtRegions = Object.fromEntries(Object.entries(propertyDistrictRegions).map(([id, region]) => [id, [region]]));
const settlementRegions = Object.fromEntries(Object.entries(propertySettlementRegions).map(([id, region]) => [id, [region]]));

function catalogControl(field: CatalogFilter): FilterField {
  const label = field.label;
  if (field.kind === "age") {
    return { key: `r${field.id}`, label, type: "range", options: [], integerRange: true,
      rangeMinimum: ageLimits.min, rangeMaximum: ageLimits.max,
      rangeHint: { min: String(ageLimits.min), max: String(ageLimits.max) } };
  }
  const key = `a${field.id}`;
  if (field.kind === "text") return {
    key, label, type: "text", options: [], toolbar: false,
    suggestions: field.native === 65 ? ["XXS", "XS", "S", "M", "L", "XL", "XXL", "3XL", "4XL"] : undefined,
  };
  const choices = Object.keys(field.options);
  const binary = field.native !== 8 && choices.length === 2 && choices.includes("0") && choices.includes("1");
  return {
    key, label, options: [ALL, ...choices], valueLabels: field.options,
    multiple: !binary, batchChoices: !binary, compactChoices: true,
    expandable: choices.length > 7, searchable: choices.length > 10,
  };
}

export function facetField(facet: SearchFacet, selected: string[]): FilterField {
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

  const multiple = facet.kind !== "boolean";
  const field: FilterField = { key: `a${facet.id}`, label: facet.title, options: [ALL, ...values], valueLabels,
    multiple, batchChoices: multiple, compactChoices: true, searchable: values.length > 12 };
  if (facet.kind === "color") return { ...field, type: "colors", swatches: options.map(option => option.value), toolbar: false };
  return { ...field, expandable: values.length > 8 };
}

export function propertyField(field: PropertyFilterField, compactChoices: boolean): FilterField {
  if (field.options) {
    const multiple = field.kind !== "deed" && field.kind !== "furnished" && field.kind !== "repair";
    const geography = field.kind === "district" || field.kind === "settlement" || field.kind === "landmark";
    const options = Object.keys(field.options);
    if (field.kind === "finish") return {
      key: "afinish", label: field.label, options: [ALL, ...options], valueLabels: field.options,
      multiple: true, compactChoices: true, toolbar: false,
      visibleWhen: { key: "arepair" },
      dependencies: [{ key: "arepair", matchRequired: true, choices: { fresh: ["renovated"], plaster: ["unrenovated"] } }],
    };
    return {
      key: `a${field.id}`, label: field.label, options: field.kind === "repair" ? options : [ALL, ...options], valueLabels: field.options,
      description: field.kind === "transaction" ? "Bu seçim təklif və axtarış elanlarına tətbiq olunur." : undefined,
      multiple, batchChoices: multiple && !geography,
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
  const toolbar = isCars ? ["make", "model", "year", "mileage", "fuel", "transmission", "intent"].includes(field.kind) : field.tier !== "advanced";
  const multiple = field.kind !== "credit" && field.kind !== "barter" && field.kind !== "delivery";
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
    expandable: options.length > 7,
    searchable: (field.kind === "make" || field.kind === "model") && options.length > 5,
    toolbar, dependencies: dependency ? [dependency] : undefined,
    visibleWhen: modelRequiresMake && dependency ? { key: dependency.key }
      : field.requires && { key: `a${field.requires.id}`, value: field.requires.value },
    compactChoices: isCars || categoryId === TRANSPORT_PARTS_CATEGORY || field.kind === "intent",
  };
}

export type ListingFilterSources = {
  linkedTopicKeys?: string[];
  catalogFields?: CatalogFilter[];
  audioTypes?: { value: AudioProductType; label: string; count: number }[];
  transportOptions?: TransportFilterOptions;
  electronicsOptions?: ElectronicsFilterOptions;
  serviceOptions?: ServiceFilterOptions;
};

export function listingFilterFields(filters: SearchFilters, source: SearchFacet[], {
  linkedTopicKeys = [], catalogFields = [], audioTypes = [], transportOptions = {}, electronicsOptions = {}, serviceOptions = {},
}: ListingFilterSources) {
  const hasIndexedSelection = (id?: number) => id !== undefined && Boolean(filters.attrs?.[id]?.length || filters.ranges?.[id]);
  const facets = source.filter(facet =>
    supportsIndexedFacet(filters.categoryId, facet.id, hasIndexedSelection(facet.id)));
  const nativeAudioFacet = facets.find(facet => filters.categoryId === AUDIO_VIDEO_CATEGORY && facet.id === AUDIO_PRODUCT_TYPE_FIELD && facet.options?.length);
  const inferredAudioTypes = [...new Set([
    ...audioTypes.map(option => option.value),
    ...[filters.audioType ?? []].flat().filter(isAudioProductType),
  ])];
  const indexedAudio = filters.categoryId === AUDIO_VIDEO_CATEGORY && (nativeAudioFacet || hasIndexedSelection(AUDIO_PRODUCT_TYPE_FIELD));
  const audioTypeKey = indexedAudio && !filters.audioType ? `a${AUDIO_PRODUCT_TYPE_FIELD}` : inferredAudioTypes.length ? "audioType" : undefined;
  const serviceCategory = isServiceCategory(filters.categoryId);
  const electronicsFields = getElectronicsFilterFields(filters.categoryId);
  const isPhone = filters.categoryId === PHONE_CATEGORY;
  const transportFields = getTransportFilterFields(filters.categoryId);
  const transportMake = transportFields.find(field => field.kind === "make");
  const transportControls = transportFields.flatMap(field => {
    const control = transportField(
      field, transportOptions[field.id] ?? [], filters.attrs?.[field.id] ?? [], filters.categoryId,
      typeof transportMake?.id === "number" ? transportMake.id : undefined,
    );
    return control ? [{ field, control }] : [];
  });
  const electronicsControls = electronicsFields.flatMap(field => {
    if (hasIndexedSelection(field.native)) return [];
    const observed = electronicsOptions[field.id] ?? [];
    const selected = filters.attrs?.[field.id] ?? [];
    const options = [...new Set([...observed.map(option => option.value), ...selected])];
    if (!options.length) return [];
    const control: FilterField = {
      key: `a${field.id}`, label: field.label, options: [ALL, ...options], compactChoices: true,
      valueLabels: Object.fromEntries(observed.map(option => [option.value, option.label])),
      toolbar: !field.advanced, searchable: options.length > 12,
      expandable: options.length > 7, multiple: field.id !== "el_delivery", batchChoices: field.id !== "el_delivery",
    };
    if (isPhone && (field.id === "el_ram" || field.id === "el_storage")) {
      control.combinations = Object.fromEntries(observed.map(option => [option.value, option.combinations ?? []]));
      control.dependencies = [
        { key: "ael_brand", matchRequired: true, choices: Object.fromEntries(observed.map(option => [option.value, option.brandValues ?? []])) },
        { key: "ael_model", matchRequired: true, choices: Object.fromEntries(observed.map(option => [option.value, option.modelValues ?? []])) },
      ];
    }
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
    if (hasIndexedSelection(field.native)) return [];
    const choices = serviceChoices(field, serviceOptions[field.id]);
    const selected = filters.attrs?.[field.id] ?? [];
    const options = [...new Set([...choices.keys(), ...selected])];
    if (!options.length) return [];
    return [{
      key: `a${field.id}`, label: field.label, options: [ALL, ...options],
      valueLabels: Object.fromEntries(choices),
      toolbar: !field.advanced, compactChoices: true, multiple: field.id !== "srv_delivery", batchChoices: field.id !== "srv_delivery",
      expandable: options.length > 7, searchable: options.length > 12,
    }];
  });
  const replacedNativeKeys = new Set(electronicsFields.filter(field => electronicsOptions[field.id]?.length).map(field => field.native));
  const phoneRoot = filters.categoryId === "5" || filters.categoryId === "33";
  // Older phone facets contain numeric test values. Preserve existing indexed links.
  if (phoneRoot) replacedNativeKeys.add(2);
  // The legacy electronics catch-all indexes test fields that its form never offers.
  if (filters.categoryId === "30") replacedNativeKeys.add(1).add(2);
  if (audioTypeKey === "audioType") replacedNativeKeys.add(AUDIO_PRODUCT_TYPE_FIELD);
  if (serviceCategory) {
    // The service index also includes legacy color and operating-system data with no service form field.
    replacedNativeKeys.add(1).add(2);
    for (const field of serviceFields) {
      if (field.native && serviceOptions[field.id]?.length) replacedNativeKeys.add(field.native);
    }
  }
  // Keep the form control stable if facets arrive while a drawer is open. Preserve existing indexed links.
  const indexedLabels = new Map<number, string>();
  const catalogControls = catalogFields.flatMap(field => {
    if (field.native !== undefined) {
      if (!hasCatalogField(filters.categoryId, field.native)) return [];
      if (hasIndexedSelection(field.native)) {
        indexedLabels.set(field.native, field.label);
        return [];
      }
      replacedNativeKeys.add(field.native);
    }
    return [catalogControl(field)];
  });
  const nativeFacets = distinguishColorFacets([...new Map(facets
    .filter(facet => !replacedNativeKeys.has(facet.id) || hasIndexedSelection(facet.id))
    .map(facet => [facet.id, { ...facet, title: indexedLabels.get(facet.id) ?? facet.title }])).values()]);

  const discovery = discoveryFields(filters.categoryId);
  // Topic shortcuts are a subset of the category links, not a second category picker.
  // Keep the control when navigation is missing or a shared URL has an active selection.
  const topicChoices = discovery.find(field => field.id === "topic")?.choices;
  const topicsInNavigation = linkedTopicKeys.length > 0 && !filters.attrs?.dx_topic?.length
    && topicChoices && Object.keys(topicChoices).every(key => linkedTopicKeys.includes(key));
  const discoveryControls: FilterField[] = discovery
    .filter(field => {
      if (!topicsInNavigation) return true;
      if (field.id === "topic") return false;
      const id = `dx_${field.id}`;
      if (filters.attrs?.[id]?.length || filters.ranges?.[id]) return true;
      return filterRequirement(filters.categoryId, (field.measure ? "r" : "a") + id)?.key !== "adx_topic";
    })
    .filter(field => filters.categoryId !== OTHER_SERVICES_CATEGORY || field.id !== "topic")
    .filter(field => !phoneRoot || field.id !== "os" || !hasIndexedSelection(2) || filters.attrs?.dx_os?.length)
    .filter(field => filters.categoryId || filters.attrs?.[`dx_${field.id}`]?.length)
    .map((field): FilterField => {
      const roomRental = filters.categoryId === APARTMENTS_CATEGORY && field.id === "topic";
      const common = {
        label: field.label, toolbar: !!field.primary,
        visibleWhen: roomRental ? {
          key: `a${APARTMENT_TRANSACTION_FIELD}`, value: APARTMENT_RENT_OPTION,
          preserveOrphan: filters.attrs?.dx_topic?.includes("rooms") && !filters.attrs[APARTMENT_TRANSACTION_FIELD],
        } : undefined,
      };
      if (field.measure) return { ...common, type: "range", key: `rdx_${field.id}`, options: [],
        rangeUnit: field.unit, integerRange: field.integer };
      const entries = Object.entries(field.choices ?? {});
      return { ...common, key: `adx_${field.id}`, options: [ALL, ...entries.map(([key]) => key)],
        valueLabels: Object.fromEntries(entries.map(([key, [label]]) => [key, label])),
        multiple: true, batchChoices: true, compactChoices: true, expandable: entries.length > 6, searchable: entries.length > 8 };
    });
  return {
    nativeAudioFacet, inferredAudioTypes, audioTypeKey, transportControls, electronicsControls, serviceControls,
    serviceCategory, catalogControls, nativeFacets, discoveryControls, hasElectronicsFields: electronicsFields.length > 0,
  };
}
