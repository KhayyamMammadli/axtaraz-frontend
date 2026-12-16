import { documentsFromText } from "./property-record";
import { AD_TYPES } from "@/features/listings/ad-types";
import type { Listing } from "@/features/listings/data";
import type { SearchFilters } from "./api";
import {
  APARTMENT_RENT_OPTION, APARTMENT_SALE_OPTION, APARTMENT_TRANSACTION_FIELD,
  GARAGE_TRANSACTION_FIELD, HOUSE_RENT_OPTION, HOUSE_SALE_OPTION, HOUSE_TRANSACTION_FIELD, getPropertyFilterFields, type PropertyFilterField,
} from "./property-filter-fields";
import { matchesPropertyLandmark, matchesWantedDistrictAlternative, propertyGeography } from "./property-geography";

type Bounds = { min?: string; max?: string };
type Selection = { field: PropertyFilterField; values?: string[]; bounds?: Bounds };
type Interval = { min: number; max: number };

const optionAliases: Record<number, Record<string, string>> = {
  [APARTMENT_TRANSACTION_FIELD]: { 841: APARTMENT_SALE_OPTION, 842: APARTMENT_RENT_OPTION },
  71: { 843: "3849", 844: "3850" },
  75: { 845: "7432", 846: "7431", 847: "7433" },
  [HOUSE_TRANSACTION_FIELD]: { 848: HOUSE_SALE_OPTION, 849: HOUSE_RENT_OPTION },
  80: { 850: "4165", 851: "4166", 852: "4167" },
  81: { 853: "4162", 854: "4163" },
  82: { 855: "3873", 856: "3874", 857: "3875" },
};

function cleanText(text: string) {
  return text.replace(/<[^>]+>/g, " ").replace(/&nbsp;|&#160;|&#xa0;/gi, " ").replace(/&sup2;|&#178;|&#xb2;/gi, "²");
}

function foldText(text: string) {
  return cleanText(text).toLocaleLowerCase("az").normalize("NFKD").replace(/\p{M}/gu, "")
    .replace(/ə/g, "e").replace(/ı/g, "i");
}

function words(text: string) {
  return foldText(text).replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

const wanted = /\b(?:axtar(?:iram|iriq|ir|ilir|isdayam)|aliram|aliriq|almaq isteyir(?:em|ik)|(?:kiraye|icare)(?:ye)? (?:gotururem|gotururuk|goturulur|goturmek isteyir(?:em|ik)|lazimdir))\b/;
const sold = /\b(?:satilir|satiram|satiriq|satiliq|satisdadir|satisa qoyulub|for sale)\b/;
const notSold = /\b(?:satiliq deyil|satilmir|satmiram|satmiriq)\b/;
const explicitRent = /\b(?:kiraye(?:ye)?|icare(?:ye)?) (?:verilir|verirem|veririk)\b|\b(?:kirayelik|for rent|to let)\b/;
const rentalTitle = /\b(?:menzil|bag evi|heyet evi|villa|ofis|obyekt|magaza|emlak) (?:kiraye|icare)\b|\b(?:kiraye|icare) (?:menzil|\d+ otaqli menzil|bag evi|heyet evi|villa|ofis|obyekt|magaza)\b/;
const recurringRent = /\b(?:ayliq|gunluk|sutkaliq) (?:kiraye|icare)\b/;
const periodicRentalTitle = /\b(?:gunluk|sutkaliq|ayliq) (?:\d+ otaqli )?(?:menzil|heyet evi|bag evi|villa|ev)\b/;
const rentalPotential = /\b(?:kiraye|icare)(?:ye)? (?:ucun|haqqi|muqavilesi|geliri|gelirli)\b/;
const notRented = /\b(?:kiraye(?:ye)?|icare(?:ye)?) (?:verilmir|vermirem|vermirik|deyil)\b/;
const bothTransactions = /\b(?:(?:satis|satilir|satiliq) (?:ve|ve ya) (?:kiraye|icare)|(?:kiraye|icare) (?:ve|ve ya) (?:satis|satilir|satiliq))\b/;

function isPropertyOffer(item: Listing, description: string, structured: boolean) {
  return item.adType !== AD_TYPES.WANTED && item.adType !== AD_TYPES.LOST
    && ((structured && item.adType === AD_TYPES.OFFER) || !wanted.test(description));
}

function exclusiveMatch(text: string, patterns: readonly (readonly [string, RegExp])[]) {
  const matches = patterns.filter(([, pattern]) => pattern.test(text));
  return matches.length === 1 ? matches[0][0] : undefined;
}

const buildingPatterns = [
  ["3849", /\byeni tikili\w*\b(?! deyil)/],
  ["3850", /\bkohne tikili\w*\b(?! deyil)/],
] as const;

const housePatterns = [
  ["7432", /\bbag evi\w*\b/],
  ["7431", /\bheyet evi\w*\b/],
  ["7433", /\bvilla\w*\b/],
] as const;

const premisesPatterns = [
  ["4165", /\bofis\w*\b/],
  ["4166", /\bobyekt\w*\b/],
  ["4167", /\bmagaza\w*\b/],
] as const;

const officeBuildingPatterns = [
  ["business_center", /\b(?:biznes|is) merkez(?:i|inde|inin)\b(?! yaninda| yaxinliginda| deyil)/],
  ["apartment", /\b(?:menzil tipli|yasayis binasinda|menzilde yerlesen|menzilde yerlesir)\b(?! deyil)/],
  ["villa", /\b(?:villa tipli|villada|villa daxilinde)\b(?! deyil)/],
] as const;

// Never use the construction year, a renovation budget or an unspecified need for work as the condition.
function repairStatus(text: string) {
  const fresh = /\b(?:yeni(?:ce)? temirli(?:dir)?|yeni(?:ce)? temir (?:olunub|edilib)|temirden yeni cixib)\b(?! deyil)/.test(text);
  const plaster = /\b(?:pod ?mayak|suvaqli(?:dir)?|suvaq merhelesinde)\b(?! (?:deyil|yox))/.test(text);
  const renovated = fresh || /\b(?:temirli(?:dir)?|temir (?:olunub|edilib)|temiri kohne(?:dir)?)\b(?! deyil)/.test(text);
  const bare = plaster || /\b(?:temirsiz(?:dir)?|temirli deyil|temir olunmayib)\b(?! deyil)/.test(text);
  if (bare === renovated || /\b(?:qismen|yarim(?:ciq)?) temirli\b/.test(text)) return;
  return { repair: renovated ? "renovated" : "unrenovated", finish: fresh ? "fresh" : plaster ? "plaster" : undefined };
}

const furnishingPatterns = [
  ["yes", /\b(?:esyali(?:dir)?|mebelli(?:dir)?|(?:esyalari|mebel) ile birlikde)\b(?! (?:deyil|verilmir|olmayacaq))/],
  ["no", /\b(?:esyasiz(?:dir)?|mebelsiz(?:dir)?|(?:esyali|mebelli) deyil)\b(?! (?:deyil|verilmir|olmayacaq))/],
] as const;

const utilities = new Map([["qaz", "gas"], ["su", "water"], ["isiq", "electricity"], ["elektrik", "electricity"]]);
const utilityNames = "(?:qaz|su|isiq|elektrik)";
const utilityList = `(${utilityNames}(?: (?:ve )?${utilityNames})*)`;
const utilityScope = `\\b${utilityList}(?: xett\\w*| enerjisi)?`;
const connectedUtility = new RegExp(`${utilityScope} (?:var(?:dir)?|movcuddur|daimi(?:dir)?|cekilib)\\b(?! idi\\b)`, "g");
const missingUtility = new RegExp(`${utilityScope} (?:yox(?:dur)?|kesilib|movcud deyil|cekilmeyib)\\b`, "g");
const nearbyUtility = /\b(?:yaxinda|yaxinliqda|yaxinliginda|yaxindadir|kucede|yaninda|yoldan kecir|qarsisinda)\b/;

function listingUtilities(title: string, description: string) {
  const present = new Set<string>();
  const absent = new Set<string>();
  for (const clause of cleanText(`${title}\n${description}`).split(/[.;!?\n]/).map(words)) {
    if (nearbyUtility.test(clause)) continue;
    for (const [pattern, connections] of [[connectedUtility, present], [missingUtility, absent]] as const) {
      for (const match of clause.matchAll(pattern)) {
        for (const term of match[1].split(" ")) {
          const utility = utilities.get(term);
          if (utility) connections.add(utility);
        }
      }
    }
  }
  for (const utility of absent) present.delete(utility);
  return present;
}

function transactionOption(fieldId: PropertyFilterField["id"], sale: boolean, text: string) {
  switch (fieldId) {
    case APARTMENT_TRANSACTION_FIELD: return sale ? APARTMENT_SALE_OPTION : APARTMENT_RENT_OPTION;
    case HOUSE_TRANSACTION_FIELD: return sale ? HOUSE_SALE_OPTION : HOUSE_RENT_OPTION;
    case GARAGE_TRANSACTION_FIELD: return sale ? "sale" : "rent";
    case 81: return sale ? "4162" : "4163";
    case 82: return sale ? "3873" : /\bicare\w*\b/.test(text) ? "3875" : "3874";
  }
}

function storedPropertyChoice(field: PropertyFilterField, value: string) {
  const key = typeof field.id === "number" ? optionAliases[field.id]?.[value] ?? value : value;
  if (isPropertyOption(field, key)) return key;
  const text = words(value);
  const label = Object.entries(field.options ?? {}).find(([, name]) => words(name) === text)?.[0];
  if (label || field.kind !== "transaction") return label ?? key;
  if (/^(?:satilir|satiliq|satis|alqi satis)$/.test(text)) return transactionOption(field.id, true, text);
  if (/^(?:kiraye\w*|icare\w*)(?: verilir)?$/.test(text)) return transactionOption(field.id, false, text);
}

function wantedTransactionMatches(field: PropertyFilterField, values: string[], text: string) {
  const buyingText = text.replace(/\b(?:kiraye\w*|icare\w*) (?:aliram|aliriq|almaq)\b/g, "");
  const sale = /\b(?:aliram|aliriq|almaq|alis|satis|satiliq)\b/.test(buyingText);
  const rent = /\b(?:kiraye\w*|icare\w*|ayliq|gunluk|sutkaliq)\b/.test(text);
  return (sale && values.includes(transactionOption(field.id, true, text) ?? ""))
    || (rent && values.includes(transactionOption(field.id, false, text) ?? ""));
}

function transactionValue(fieldId: PropertyFilterField["id"], item: Listing, title: string, text: string) {
  if (bothTransactions.test(text)) return undefined;
  const sale = (sold.test(text) || /^(?:satis|satiliq)\b/.test(title)) && !notSold.test(text);
  const garageRental = fieldId === GARAGE_TRANSACTION_FIELD && /\b(?:(?:kiraye|icare) qaraj|qaraj (?:kiraye|icare))\b/.test(title);
  const rent = (explicitRent.test(text) || recurringRent.test(text) || ((garageRental || rentalTitle.test(title) || periodicRentalTitle.test(title)) && !rentalPotential.test(title))) && !notRented.test(text);
  if (sale && rent) return undefined;
  if (!sale && !rent) {
    if (fieldId === APARTMENT_TRANSACTION_FIELD && isLegacyHomeSale(item, text, squareMetres)) return APARTMENT_SALE_OPTION;
    if (fieldId === HOUSE_TRANSACTION_FIELD && isLegacyHomeSale(item, text, sot)) return HOUSE_SALE_OPTION;
    // Older garage offers lack a transaction field. Infer sale only when price, area and ownership documents agree.
    if (fieldId === GARAGE_TRANSACTION_FIELD && /\b(?:sene[dt]li|kupcali|cixarisli)\b/.test(text)
      && isLegacyHomeSale(item, text, squareMetres, 10_000)) return "sale";
    return undefined;
  }
  return transactionOption(fieldId, sale, text);
}

function numericValue(value: string) {
  const normalized = value.trim().replace(",", ".");
  if (!/^(?:\d+|\d{1,3}(?:\s+\d{3})+)(?:\.\d+)?$/.test(normalized)) return undefined;
  const amount = Number(normalized.replace(/\s+/g, ""));
  return Number.isFinite(amount) && amount > 0 ? amount : undefined;
}

const squareMetres = /(?<![\d.,-])(\d+(?:[ \u00a0\u202f]\d{3})*(?:[.,]\d+)?)\s*(?:[-–—]\s*(\d+(?:[ \u00a0\u202f]\d{3})*(?:[.,]\d+)?))?\s*(?:[mм]\s*\^?[²2]|kv\.?\s*m\.?|kvadrat\s*metr|кв\.?\s*м\.?)(?![\p{L}\p{N}])/giu;
const sot = /(?<![\d.,-])(\d+(?:[ \u00a0\u202f]\d{3})*(?:[.,]\d+)?)\s*(?:[-–—]\s*(\d+(?:[ \u00a0\u202f]\d{3})*(?:[.,]\d+)?))?\s*sot(?![\p{L}\p{N}])/giu;

function describesPlot(text: string, start: number, end: number) {
  const preceding = words(text.slice(0, start).split(/[,;.!?\n]/).at(-1) ?? "");
  const following = words(text.slice(end).split(/[,;.!?\n]/)[0] ?? "");
  return /\b(?:torpaq|torpagin|heyet(?:in|i)?)(?: sahe\w*)?$/.test(preceding)
    || /^(?:torpaq\b|torpagin\b|heyet(?:in|i)\b|heyet sahe\w*\b)/.test(following);
}

function textualArea(text: string, pattern: RegExp, houseArea: boolean): Interval | undefined {
  let value: Interval | undefined;
  const clean = cleanText(text);
  for (const match of clean.matchAll(pattern)) {
    if (houseArea && describesPlot(clean, match.index, match.index + match[0].length)) continue;
    const min = numericValue(match[1]);
    const max = match[2] ? numericValue(match[2]) : min;
    if (min === undefined || max === undefined || min > max) continue;
    if (value && (value.min !== min || value.max !== max)) return undefined;
    value = { min, max };
  }
  return value;
}

const legacySaleMinimumPrice = 50_000;
const rentalOrExchangeTerms = /\b(?:kiray[ae]|icare|ayliq|gunluk|sutkaliq|illik|heftelik|depozit|barter|mubadile|deyisirem|deyisdirilir|rent|lease|deposit)\w*\b|\bper (?:day|week|month|year)\b/;
const russianRentalTerms = /(?:^|\s)(?:аренд\p{L}*|сдам|сдается|помесячно)(?=\s|$)/u;

// Legacy offers can lack the transaction field. Only infer a sale when several clues agree.
function isLegacyHomeSale(item: Listing, text: string, areaPattern: RegExp, minimumPrice = legacySaleMinimumPrice) {
  const price = item.priceAmount ?? 0;
  if (item.adType !== AD_TYPES.OFFER || !Number.isFinite(price) || price < minimumPrice
      || notSold.test(text) || rentalOrExchangeTerms.test(text) || russianRentalTerms.test(text)
      || rentPeriods(`${item.title} ${item.description ?? ""}`, false).length) return false;

  const area = textualArea(`${item.title} ${item.description ?? ""}`, areaPattern, false);
  return area !== undefined && area.min === area.max;
}

function matchesRooms(values: string[], raw?: string | number) {
  const count = Number(raw);
  return Number.isInteger(count) && count > 0 && (values.includes(String(count)) || (values.includes("5plus") && count >= 5));
}

function roomCount(text: string) {
  const normalized = foldText(text);
  const matches = new Set([...normalized.matchAll(/(?<![\p{L}\p{N}])(\d{1,2})\s*otaq(?:li|dir)?\b/gu)]
    .filter(match => !/\d\s*[+–—-]\s*$/.test(normalized.slice(0, match.index)))
    .map(match => match[1]));
  return matches.size === 1 ? [...matches][0] : undefined;
}

const rentalCadences = [
  ["daily", /\b(?:gunluk|sutkaliq|her gun)(?: kiraye(?:ye)?| icare(?:ye)?| menzil| ev| verilir| \d+\b)|\b(?:gunu|gune|bir gece|gecesi) \d+\b|\b(?:azn|manat) (?:gun|gece)\b|\b(?:kiraye )?muddeti (?:gunluk|sutkaliq)\b/],
  ["monthly", /\b(?:ayliq|her ay)(?: kiraye(?:ye)?| icare(?:ye)?| menzil| ev| verilir| \d+\b)|\b(?:ayi|aya) \d+\b|\b(?:azn|manat) ay\b|\b(?:kiraye )?muddeti ayliq\b/],
] as const;

function rentPeriods(value: string, explicitField: boolean) {
  const text = words(value.replace(/₼/g, " AZN "));
  if (explicitField) {
    if (/^(?:daily|gunluk|sutkaliq|her gun|1 gun)$/.test(text)) return ["daily"];
    if (/^(?:monthly|ayliq|her ay|1 ay)$/.test(text)) return ["monthly"];
  }
  const affirmed = text.replace(/\b(?:gunluk|sutkaliq|ayliq)(?: kiraye(?:ye)?| icare(?:ye)?)? (?:deyil|verilmir|vermirem|vermirik)\b/g, "");
  if (/\b(?:(?:gunluk|sutkaliq) (?:ve|ve ya) ayliq|ayliq (?:ve|ve ya) (?:gunluk|sutkaliq))(?: kiraye(?:ye)?| verilir)\b/.test(affirmed)) {
    return ["daily", "monthly"];
  }
  const period = exclusiveMatch(affirmed, rentalCadences);
  return period ? [period] : [];
}

function floorDetails(text: string) {
  let floor: number | undefined;
  let total: number | undefined;
  const normalized = foldText(text);
  const candidates: [string, string | undefined][] = [];
  for (const match of normalized.matchAll(/\b(\d{1,3})\s*\/\s*(\d{1,3})\s*(?:-\s*)?mertebe\w*\b|\bmertebe\s*[:=]?\s*(\d{1,3})\s*\/\s*(\d{1,3})\b/g)) {
    candidates.push([match[1] ?? match[3], match[2] ?? match[4]]);
  }
  for (const match of normalized.matchAll(/\b(\d{1,3})\s*(?:-\s*)?mertebeli\s+(?:[\p{L}]+\s+){0,4}(\d{1,3})\s*(?:-?\s*(?:ci|cu)\s*)?mertebe(?!li)\w*\b/gu)) {
    candidates.push([match[2], match[1]]);
  }

  if (!candidates.length) {
    for (const match of normalized.matchAll(/\b(\d{1,3})\s*-?\s*(?:ci|cu)\s*mertebe(?!li)\w*\b|\bmertebe\s*[:=]\s*(\d{1,3})\b/g)) {
      candidates.push([match[1] ?? match[2], undefined]);
    }
  }

  for (const [rawFloor, rawTotal] of candidates) {
    const current = Number(rawFloor);
    const height = rawTotal === undefined ? undefined : Number(rawTotal);
    if (current < 1 || (height !== undefined && current > height)) continue;
    if ((floor !== undefined && floor !== current) || (height !== undefined && total !== undefined && height !== total)) return;
    floor = current;
    total = height ?? total;
  }

  const heights = normalized.matchAll(/\bbinanin\s+mertebe\s+sayi\s*[:=]\s*(\d{1,3})\b/g);
  for (const match of heights) {
    const height = Number(match[1]);
    if (height < 1 || (floor !== undefined && floor > height) || (total !== undefined && total !== height)) return;
    total = height;
  }
  return { floor, total };
}

const deedDocument = "(?:cixaris[iu]?|kupca(?:si)?)";
const noDeed = new RegExp(`\\b(?:${deedDocument} (?:yox(?:dur)?|deyil|verilmeyib|alinmayib)|cixarissiz|kupcasiz|(?:cixarisli|kupcali) deyil)\\b`, "g");
const hasDeed = new RegExp(`\\b(?:${deedDocument} (?:var(?:dir)?|movcuddur)|cixarisli|kupcali|sened(?:i|in novu)? ${deedDocument})\\b(?! (?:yox(?:dur)?|deyil|alinacaq|verilecek))`);

function deedValue(text: string) {
  const negative = text.search(noDeed) >= 0;
  const positive = hasDeed.test(text.replace(noDeed, ""));
  if (negative !== positive) return positive ? "yes" : "no";
}

function requestedPropertyFeature(item: Listing, read: (text: string) => string | undefined) {
  const unspecified = /\b(?:olmasin|istemirem|istemirik|lazim deyil|vacib deyil|ferqi yoxdur|ferq etmez)\b/;
  const states = new Set<string>();
  for (const clause of cleanText(`${item.title}\n${item.description ?? ""}`).split(/[.;!?\n]/).map(words)) {
    if (unspecified.test(clause)) continue;
    const state = read(clause);
    if (state) states.add(state);
  }
  if (states.size === 1) return [...states][0];
}

export function isPropertyRange(field: PropertyFilterField) {
  return field.kind === "area" || field.kind === "landArea" || isPropertyFloorRange(field);
}

export function isPropertyFloorRange(field: PropertyFilterField) {
  return field.kind === "floor" || field.kind === "buildingFloors";
}

export function isPropertyOption(field: PropertyFilterField, value: string) {
  return Boolean(field.options && Object.hasOwn(field.options, value));
}

export function selectedPropertyFilters(filters: SearchFilters): Selection[] {
  const selected: Selection[] = [];
  for (const field of getPropertyFilterFields(filters.categoryId)) {
    if (field.requires && !filters.attrs?.[field.requires.id]?.includes(field.requires.value)) continue;
    if (isPropertyRange(field)) {
      const bounds = filters.ranges?.[field.id];
      if (bounds?.min !== undefined || bounds?.max !== undefined) selected.push({ field, bounds });
    } else {
      const values = filters.attrs?.[field.id]?.filter(value => isPropertyOption(field, value));
      if (values?.length) selected.push({ field, values });
    }
  }
  return selected;
}

export function withoutPropertyFilters(filters: SearchFilters, selected: Selection[]): SearchFilters {
  const attrs = { ...filters.attrs };
  const ranges = { ...filters.ranges };
  for (const { field } of selected) {
    delete attrs[field.id];
    delete ranges[field.id];
  }
  return { ...filters, attrs, ranges };
}

export function propertyMatches(item: Listing, selected: Selection[]) {
  if (!selected.length) return true;
  const title = words(item.title);
  const details = item.description ?? "";
  const text = `${title} ${words(details)}`;
  const geography = selected.some(({ field }) => field.kind === "district" || field.kind === "settlement")
    ? propertyGeography(item) : undefined;
  const stored = item.property;
  const levels = selected.some(({ field }) => isPropertyFloorRange(field) || field.kind === "floorPosition");
  const parsed = levels && (!stored?.floor || !stored?.buildingFloors) ? floorDetails(`${item.title}\n${details}`) : undefined;
  const floor = { floor: stored?.floor ?? parsed?.floor, total: stored?.buildingFloors ?? parsed?.total };
  if (levels && floor.floor && floor.total && floor.floor > floor.total) return false;
  return selected.every(({ field, values, bounds }) => {
    const raw = field.native === false || typeof field.id !== "number" ? undefined : item.formFieldValues?.[field.id]?.toString().trim();
    if (bounds) {
      if (isPropertyFloorRange(field)) {
        const measurement = field.kind === "floor" ? floor?.floor : floor?.total;
        return measurement !== undefined && measurement >= Number(bounds.min ?? 1) && measurement <= Number(bounds.max ?? Infinity);
      }
      const areaPattern = field.kind === "landArea" ? sot : squareMetres;
      const houseArea = field.id === 77;
      const known = raw ? numericValue(raw) : undefined;
      const area = raw
        ? known === undefined ? textualArea(raw, areaPattern, false) : { min: known, max: known }
        : textualArea(item.title, areaPattern, houseArea) ?? textualArea(details, areaPattern, houseArea);
      return Boolean(area && area.max >= Number(bounds.min ?? 0) && area.min <= Number(bounds.max ?? Infinity));
    }

    if (!values) return true;
    if (field.kind === "transaction" && (item.adType === AD_TYPES.WANTED || (!item.adType && wanted.test(title)))) {
      const stored = raw && storedPropertyChoice(field, raw);
      return stored && isPropertyOption(field, stored) ? values.includes(stored) : wantedTransactionMatches(field, values, text);
    }
    if (field.kind === "document") {
      if (item.adType === AD_TYPES.LOST) return false;
      if (stored?.documentType) return values.includes(stored.documentType);
      if (values.includes("deed") && (stored?.deed ?? deedValue(text)) === "yes") return true;
      return documentsFromText(text).some(type => values.includes(type));
    }
    if (field.kind === "deed" && stored?.deed) return item.adType !== AD_TYPES.LOST && values.includes(stored.deed);
    if ((field.kind === "deed" || field.kind === "furnished") && item.adType === AD_TYPES.WANTED) {
      const read = field.kind === "deed" ? deedValue : (value: string) => exclusiveMatch(value, furnishingPatterns);
      return values.includes(requestedPropertyFeature(item, read) ?? "");
    }
    if ((field.kind === "transaction" || field.kind === "deed" || field.kind === "furnished")
        && !isPropertyOffer(item, text, Boolean(raw))) return false;
    if (field.kind === "rentPeriod") return rentPeriods(raw || `${item.title}. ${details}`, Boolean(raw)).some(period => values.includes(period));
    if (raw && typeof field.id === "number") {
      if (field.kind === "rooms") return matchesRooms(values, numericValue(raw) ?? roomCount(raw));
      return values.includes(storedPropertyChoice(field, raw) ?? "");
    }
    switch (field.kind) {
      case "intent": return item.adType !== undefined && values.includes(item.adType);
      case "utilities": {
        if (!isPropertyOffer(item, text, false)) return false;
        const connected = listingUtilities(item.title, details);
        return values.some(value => connected.has(value));
      }
      case "rooms": return matchesRooms(values, roomCount(item.title) ?? roomCount(details));
      case "building": return values.includes(exclusiveMatch(text, buildingPatterns) ?? "");
      case "propertyType": return values.includes(exclusiveMatch(title, field.id === 75 ? housePatterns : premisesPatterns) ?? "");
      case "transaction": return values.includes(transactionValue(field.id, item, title, text) ?? "");
      case "district": return values.includes(geography?.district ?? "") || matchesWantedDistrictAlternative(item, values);
      case "settlement": return values.includes(geography?.settlement ?? "");
      case "landmark": return matchesPropertyLandmark(item, values);
      case "deed": return values.includes(deedValue(text) ?? "");
      case "repair":
      case "finish": return values.includes(repairStatus(text)?.[field.kind] ?? "");
      case "furnished": return values.includes(exclusiveMatch(text, furnishingPatterns) ?? "");
      case "officeBuilding": return values.includes(exclusiveMatch(text, officeBuildingPatterns) ?? "");
      case "floorPosition":
        return values.every(value => {
          const level = floor?.floor;
          if (level === undefined) return false;
          if (value === "not-first") return level > 1;
          if (floor?.total === undefined) return false;
          return value === "only-last" ? level === floor.total : level < floor.total;
        });
      default: return false;
    }
  });
}
