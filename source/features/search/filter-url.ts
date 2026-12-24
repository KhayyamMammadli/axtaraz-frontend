import { documentEvidence } from "./property-record";
import { AD_TYPE_VALUES } from "@/features/listings/ad-types";
import { clearIrrelevantFilters } from "./filter-relevance";
import { discoveryFields } from "./discovery-filters";
import { AGE_FIELD, ageLimits, DATING_CATEGORY, catalogFieldKey, supportsIndexedFacet, LOST_ITEMS, usesCatalogForm } from "./catalog-scope";
import { lostItemFields } from "./lost-item-filters";
import type { SearchFilters } from "./api";
import { normalizeFilterNumber } from "./filter-number";
import { parsePlateSearch, REGISTRATION_PLATES_CATEGORY, writePlateSearch } from "@/features/listings/registration-plates";
import { MOBILE_NUMBERS_CATEGORY, parseMobileNumberQuery, writeMobileNumberQuery } from "@/features/listings/mobile-numbers";
import { normalizeSearchPrice } from "./price-range";
import { isSellerType } from "./seller-types";
import { AUDIO_PRODUCT_TYPE_FIELD, AUDIO_VIDEO_CATEGORY, isAudioProductType } from "./audio-product-types";
import { APARTMENTS_CATEGORY, APARTMENT_RENT_OPTION, APARTMENT_TRANSACTION_FIELD, getPropertyFilterFields } from "./property-filter-fields";
import { BAKU, PROPERTY_DISTRICT_FIELD, PROPERTY_LANDMARK_FIELD, PROPERTY_SETTLEMENT_FIELD, canonicalPropertyRegion, propertyDistrictRegions, propertySettlementDistricts, propertySettlementRegions } from "./property-geography";
import { isPropertyFloorRange, isPropertyOption, isPropertyRange } from "./property-filter-values";
import { getTransportFilterFields } from "./transport-filter-fields";
import { isTransportOption, isTransportRange } from "./transport-filter-values";
import { getElectronicsFilterFields, televisionFields, TV_CATEGORY } from "./electronics-filters";
import { getServiceFilterFields, isServiceFilterValue, mergeServiceTopics } from "./service-filters";

/**
 * Filters of /full-search in the URL:
 *   category=<id>  type=offer|wanted|lost  audio_type=<type,...>  seller=business|individual  price_from= price_to=  sort=newest|oldest|cheap|expensive
 *   a<field id>=<value> (transport facets accept comma-separated or repeated values)   r<field id>=<min>~<max>
 *   rfloor=<min>~<max>   rbuilding_floors=<min>~<max>   afloor_position=<choice>   adeed=yes|no   adocument_type=deed|contract|technical|municipal   arepair=<choice>   afurnished=yes|no   aoffice_building=<choice>
 *   aproperty_intent=offer|wanted   aproperty_utilities=gas|water|electricity
 *   aproperty_district=<district>   aproperty_settlement=<settlement>   aproperty_landmark=<landmark>   agarage_transaction=sale|rent
 *   atire_size=<measurement>   atire_width=<mm>   atire_profile=<percent>   arim_diameter=<inches>   arim_bolt_pattern=<pattern>   atire_season=<choice>
 *   atransport_intent=offer|wanted|lost   avehicle_credit=1   avehicle_barter=1
 *   rwork_hours=<min>~<max>   rvessel_length=<min>~<max>   rvessel_power=<min>~<max>   rseat_count=<min>~<max>
 *   ael_<field>=<choice> (supported electronics scopes only)
 *   asrv_<field>=<choice> (supported service scopes only; comma-separated or repeated values)
 *   aform_<id>=<choice,...>  atext_<id>=<text>  rform_125=<min>~<max>  alost_<field>=<choice,...>
 *   plate_region=<code>   plate_series=<letters>   plate_series_second=<last letter when only it is selected>   plate_serial=<digits>
 *   tel_prefix=<code>   tel_digits=<pattern>
 * Other params (title, location, metro, photo, match) are kept as they are.
 */
export type UrlParams = Record<string, string | string[] | undefined>;

export const SORTS = { newest: "Ən yenilər", oldest: "Ən köhnələr", cheap: "Ən ucuz", expensive: "Ən bahalı" } as const;
export const DATE_SORTS = { newest: SORTS.newest, oldest: SORTS.oldest };
export const isSearchSort = (value: string | undefined): value is keyof typeof SORTS => value !== undefined && Object.hasOwn(SORTS, value);
const first = (value: string | string[] | undefined) => Array.isArray(value) ? value[0] : value;
export const attributeFilterKey = /^a(dx_[a-z_]+|\d+|property_(?:intent|utilities|district|settlement|landmark)|garage_transaction|floor_position|document_type|deed|repair|finish|furnished|office_building|transport_intent|wheel_kind|tire_size|tire_width|tire_profile|rim_diameter|rim_bolt_pattern|tire_season|vehicle_(?:credit|barter|drive_system|accident|paint|equipment)|(?:el|srv|lost)_[a-z]+|(?:form|text)_\d{1,6})$/;
export const rangeFilterKey = /^r(dx_[a-z_]+|\d+|floor|building_floors|work_hours|vessel_length|vessel_power|seat_count|form_125)$/;

export function searchParamsRecord(params: URLSearchParams): UrlParams {
  const result: UrlParams = Object.create(null);
  params.forEach((value, key) => {
    const existing = result[key];
    if (Array.isArray(existing)) existing.push(value);
    else result[key] = existing === undefined ? value : [existing, value];
  });
  return result;
}

function isIndexedChoice(category: string | undefined, id: string) {
  return (category === AUDIO_VIDEO_CATEGORY && id === String(AUDIO_PRODUCT_TYPE_FIELD))
    || catalogFieldKey(category, Number(id))?.startsWith("form_");
}

/** Keep saved apartment links usable after merging the old duplicate controls. */
export function normalizeApartmentQuery(params: UrlParams): UrlParams {
  if (first(params.category) !== APARTMENTS_CATEGORY) return params;
  const { adx_apartment_document, adx_apartment_finish, ...remaining } = params;
  function merge(legacy: UrlParams[string], key: string, valid: (value: string) => boolean) {
    const split = (raw: UrlParams[string]) => [raw ?? []].flat().flatMap(entry => entry.split(","));
    const values = split(legacy).filter(valid);
    if (values.length) remaining[key] = [...new Set([...split(remaining[key]), ...values])].join(",");
  }
  merge(adx_apartment_document, "adocument_type", value => Object.hasOwn(documentEvidence, value));
  merge(adx_apartment_finish, "afinish", value => value === "fresh" || value === "plaster");
  // Only the legacy field was independently selectable. Clearing the parent
  // in a current link must also clear the otherwise hidden finish filter.
  if (!remaining.arepair && !adx_apartment_finish) delete remaining.afinish;
  if (!remaining.arepair && remaining.afinish) {
    const choices = [remaining.afinish].flat().flatMap(entry => entry.split(","));
    if (choices.length === 1) remaining.arepair = choices[0] === "fresh" ? "renovated" : choices[0] === "plaster" ? "unrenovated" : undefined;
  }
  return remaining;
}

export function parseFilters(input: UrlParams): SearchFilters {
  const params = normalizeApartmentQuery(input);
  const filters: SearchFilters = { attrs: {}, ranges: {} };
  const category = first(params.category);
  if (category && /^\d+$/.test(category)) filters.categoryId = category;
  if (filters.categoryId === REGISTRATION_PLATES_CATEGORY) filters.registrationPlate = parsePlateSearch(key => first(params[key]));
  if (filters.categoryId === MOBILE_NUMBERS_CATEGORY) filters.mobileNumber = parseMobileNumberQuery(key => first(params[key]));
  if (filters.categoryId === AUDIO_VIDEO_CATEGORY) {
    const audio = [...new Set([params.audio_type ?? []].flat().flatMap(value => value.split(",")).filter(isAudioProductType))];
    if (audio.length) filters.audioType = audio.length === 1 ? audio[0] : audio;
  }
  const seller = first(params.seller);
  if (isSellerType(seller)) filters.sellerType = seller;
  const dating = filters.categoryId === DATING_CATEGORY;
  if (!dating) {
    filters.priceFrom = normalizeSearchPrice(first(params.price_from));
    filters.priceTo = normalizeSearchPrice(first(params.price_to));
  }
  const sort = first(params.sort);
  if (isSearchSort(sort) && (!dating || Object.hasOwn(DATE_SORTS, sort))) filters.sortBy = sort;
  const propertyFields = getPropertyFilterFields(filters.categoryId);
  const transportFields = getTransportFilterFields(filters.categoryId);
  const electronicsFields = getElectronicsFilterFields(filters.categoryId);
  const serviceFields = getServiceFilterFields(filters.categoryId);
  const discovery = discoveryFields(filters.categoryId);
  const catalog = usesCatalogForm(filters.categoryId);
  const requested = [params.type ?? []].flat().flatMap(value => value.split(","));
  const adTypes = AD_TYPE_VALUES.filter(type => requested.includes(type));
  if (adTypes.length) {
    const intent = [...propertyFields, ...transportFields].find(field => field.kind === "intent");
    if (intent?.options && adTypes.every(type => Object.hasOwn(intent.options!, type))) filters.attrs![intent.id] = adTypes;
    else filters.adTypes = adTypes;
  }
  for (const [key, value] of Object.entries(params)) {
    const attr = attributeFilterKey.exec(key), range = rangeFilterKey.exec(key);
    if (attr && value !== undefined) {
      const field = propertyFields.find(field => String(field.id) === attr[1]);
      const transport = transportFields.find(field => String(field.id) === attr[1]);
      const service = serviceFields.find(field => field.id === attr[1]);
      const electronics = electronicsFields.find(field => field.id === attr[1]);
      const raw = [value].flat();
      const native = /^\d+$/.test(attr[1]);
      if (native && catalog && !supportsIndexedFacet(filters.categoryId, Number(attr[1]), true)) continue;
      if (native && (propertyFields.length || transportFields.length) && !field && !transport) continue;
      if (native && filters.categoryId === LOST_ITEMS) continue;
      if (/^(form|text)_/.test(attr[1]) && catalogFieldKey(filters.categoryId, Number(attr[1].split("_")[1])) !== attr[1]) continue;
      if (attr[1].startsWith("dx_")) {
        const choices = discovery.find(field => `dx_${field.id}` === attr[1])?.choices;
        const valid = [...new Set(raw.flatMap(item => item.split(",")))].filter(option => choices && Object.hasOwn(choices, option));
        if (valid.length) filters.attrs![attr[1]] = valid;
        continue;
      }
      if (attr[1].startsWith("text_")) {
        const text = raw[0]?.trim().slice(0, 80);
        if (text) filters.attrs![attr[1]] = [text];
        continue;
      }
      const lost = filters.categoryId === LOST_ITEMS && lostItemFields.find(item => item.id === attr[1]);
      const form = attr[1].startsWith("form_") && attr[1] !== AGE_FIELD;
      const indexedChoices = native && isIndexedChoice(filters.categoryId, attr[1]);
      const candidates = [...new Set((field || transport || service || electronics || lost || form || indexedChoices ? raw.flatMap(item => item.split(",")) : raw)
        .filter(item => item && item.length <= 255))].slice(0, 30);
      if (lost || form || (indexedChoices && catalog)) {
        const binary = /^(?:form_)?(?:8|9|144)$/.test(attr[1]);
        const values = candidates.filter(option => lost ? Object.hasOwn(lost.options, option)
          : binary ? option === "0" || option === "1" : /^\d{1,12}$/.test(option));
        if (values.length) filters.attrs![attr[1]] = values;
        continue;
      }
      if (service) {
        const values = candidates.filter(value => isServiceFilterValue(service, value));
        if (values.length) filters.attrs![attr[1]] = values;
        continue;
      }
      if (electronics) {
        const values = candidates.filter(value => electronics.id === "el_delivery"
          ? value === "var" || value === "yoxdur" : /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value));
        if (values.length) filters.attrs![attr[1]] = values;
        continue;
      }
      if (!field && !transport && !/^\d+$/.test(attr[1])) continue;
      const values = field ? candidates.filter(value => isPropertyOption(field, value)) : transport
        ? candidates.filter(value => isTransportOption(transport, value)
          || Boolean(typeof transport.id === "number" && transport.options && transport.kind !== "delivery" && /^\d{1,9}$/.test(value)))
        : candidates;
      if (values.length) filters.attrs![attr[1]] = values;
    }
    if (range && typeof first(value) === "string") {
      const parts = first(value)!.split("~");
      if (parts.length !== 2) continue;
      const [from, to] = parts;
      const field = propertyFields.find(field => String(field.id) === range[1]);
      const transport = transportFields.find(field => String(field.id) === range[1]);
      if (/^\d+$/.test(range[1])) {
        if (catalog && !supportsIndexedFacet(filters.categoryId, Number(range[1]), true)) continue;
        if ((propertyFields.length || transportFields.length) && !field && !transport) continue;
        if (filters.categoryId === LOST_ITEMS) continue;
      }
      const age = filters.categoryId === DATING_CATEGORY && range[1] === AGE_FIELD;
      const extra = discovery.find(field => field.measure && `dx_${field.id}` === range[1]);
      if (!extra && !age && !field && !transport && !/^\d+$/.test(range[1])) continue;
      if ((field && !isPropertyRange(field)) || (transport && !isTransportRange(transport))) continue;
      const floor = field && isPropertyFloorRange(field);
      const format = extra?.integer || age || floor || transport?.range?.integer ? "integer" : "decimal";
      const min = normalizeFilterNumber(from, format), max = normalizeFilterNumber(to, format);
      if ((from.trim() && min === undefined) || (to.trim() && max === undefined)) continue;
      if (age && [min, max].some(value => value !== undefined && (Number(value) < ageLimits.min || Number(value) > ageLimits.max))) continue;
      const minimum = floor ? 1 : transport?.range?.minimum;
      if (minimum !== undefined && (Number(min) < minimum || Number(max) < minimum)) continue;
      if (min !== undefined && max !== undefined && Number(min) > Number(max)) continue;
      if (min || max) filters.ranges![range[1]] = { min, max };
    }
  }
  // Keep only one representation when an old indexed link overlaps its local control.
  for (const id of Object.keys(filters.attrs!)) {
    if (/^(form|text)_/.test(id)) delete filters.attrs![id.split("_")[1]];
  }
  for (const field of [...electronicsFields, ...serviceFields]) {
    if (field.native !== undefined && filters.attrs![field.id]?.length) delete filters.attrs![field.native];
  }
  if (filters.audioType) delete filters.attrs![AUDIO_PRODUCT_TYPE_FIELD];
  if (filters.categoryId === APARTMENTS_CATEGORY && filters.attrs?.finish && filters.attrs.repair) {
    const target = filters.attrs.repair[0] === "renovated" ? "fresh" : "plaster";
    if (filters.attrs.finish.includes(target)) filters.attrs.finish = [target];
    else delete filters.attrs.finish;
  }
  if (filters.attrs!.property_intent || filters.attrs!.transport_intent) delete filters.adTypes;
  const locations = [params.location ?? []].flat().filter(Boolean).map(canonicalPropertyRegion);
  const retain = (field: string, isCompatible: (value: string) => boolean) => {
    const values = filters.attrs?.[field]?.filter(isCompatible);
    if (values?.length) filters.attrs![field] = values;
    else delete filters.attrs![field];
  };
  if (locations.length) {
    retain(PROPERTY_DISTRICT_FIELD, value => locations.includes(propertyDistrictRegions[value]));
    retain(PROPERTY_SETTLEMENT_FIELD, value => locations.includes(propertySettlementRegions[value]));
    if (!locations.includes(BAKU)) delete filters.attrs![PROPERTY_LANDMARK_FIELD];
  }
  const districts = filters.attrs?.[PROPERTY_DISTRICT_FIELD];
  if (districts?.length) {
    retain(PROPERTY_SETTLEMENT_FIELD, value => propertySettlementDistricts[value]?.some(district => districts.includes(district)));
  }
  for (const field of [...propertyFields, ...transportFields]) {
    if (field.requires && !filters.attrs?.[field.requires.id]?.includes(field.requires.value)) delete filters.attrs![field.id];
  }
  // An unscoped room shortcut stays local. Explicit sale-only searches cannot include it.
  if (filters.categoryId === APARTMENTS_CATEGORY && filters.attrs?.dx_topic?.includes("rooms")) {
    const operations = filters.attrs[APARTMENT_TRANSACTION_FIELD];
    if (operations?.length && !operations.includes(APARTMENT_RENT_OPTION)) delete filters.attrs.dx_topic;
  }
  if (!filters.attrs?.el_brand?.length) delete filters.attrs!.el_model;
  const make = transportFields.find(field => field.kind === "make");
  const model = transportFields.find(field => field.kind === "model");
  if (make && model && !filters.attrs?.[make.id]?.length) delete filters.attrs![model.id];
  if (filters.categoryId === TV_CATEGORY && filters.attrs?.el_type?.length && !filters.attrs.el_type.includes("televizorlar")) {
    for (const key of televisionFields) delete filters.attrs[key];
  }
  const parsed = filters.attrs?.srv_type ? mergeServiceTopics(filters) : filters;
  clearIrrelevantFilters(parsed);
  return parsed;
}

/** The query string of the filters, keeping the params of the page which are not filters */
export function filtersToQuery(current: URLSearchParams, filters: SearchFilters): string {
  const next = new URLSearchParams();
  current.forEach((value, key) => {
    if (!/^(category|type|audio_type|seller|price_from|price_to|sort)$/.test(key) && !attributeFilterKey.test(key) && !rangeFilterKey.test(key)) next.append(key, value);
  });
  if (filters.categoryId) next.set("category", filters.categoryId);
  writePlateSearch(next, filters.categoryId === REGISTRATION_PLATES_CATEGORY
    ? filters.registrationPlate ?? parsePlateSearch(key => current.get(key) ?? undefined) : undefined);
  writeMobileNumberQuery(next, filters.categoryId === MOBILE_NUMBERS_CATEGORY
    ? filters.mobileNumber ?? parseMobileNumberQuery(key => current.get(key) ?? undefined) : undefined);
  if (filters.adTypes?.length) next.set("type", filters.adTypes.join(","));
  if (filters.categoryId === AUDIO_VIDEO_CATEGORY && filters.audioType) {
    const types = [filters.audioType].flat().filter(isAudioProductType);
    if (types.length) next.set("audio_type", types.join(","));
  }
  if (filters.sellerType) next.set("seller", filters.sellerType);
  const dating = filters.categoryId === DATING_CATEGORY;
  if (!dating) {
    if (filters.priceFrom) next.set("price_from", filters.priceFrom);
    if (filters.priceTo) next.set("price_to", filters.priceTo);
  }
  if (filters.sortBy && (!dating || Object.hasOwn(DATE_SORTS, filters.sortBy))) next.set("sort", filters.sortBy);
  const propertyOptions = new Set(getPropertyFilterFields(filters.categoryId).filter(field => field.options).map(field => String(field.id)));
  const transportOptions = new Set(getTransportFilterFields(filters.categoryId).filter(field => !field.range).map(field => String(field.id)));
  const serviceOptions = new Set(getServiceFilterFields(filters.categoryId).map(field => field.id));
  for (const [field, values] of Object.entries(filters.attrs ?? {})) {
    if (!values.length) continue;
    // The router's segment cache can collapse repeated query keys during navigation.
    const indexedChoices = isIndexedChoice(filters.categoryId, field);
    if (propertyOptions.has(field) || transportOptions.has(field) || serviceOptions.has(field) || /^(el|form|lost|dx)_/.test(field) || indexedChoices) {
      next.set(`a${field}`, values.join(","));
    } else values.forEach(value => next.append(`a${field}`, value));
  }
  for (const [field, range] of Object.entries(filters.ranges ?? {})) {
    const min = normalizeFilterNumber(range.min, "decimal");
    const max = normalizeFilterNumber(range.max, "decimal");
    if (min || max) next.set(`r${field}`, `${min ?? ""}~${max ?? ""}`);
  }
  next.sort();
  return next.toString();
}
