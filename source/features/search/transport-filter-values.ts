import type { Listing } from "@/features/listings/data";
import { AD_TYPES } from "@/features/listings/ad-types";
import type { SearchFilters } from "./api";
import { declaredDelivery, describedDelivery } from "./listing-delivery";
import {
  getTransportFilterFields, PARTS_PRODUCT_FIELD, TRANSPORT_CARS_CATEGORY, WHEELS_PRODUCT_OPTION,
  type TransportFilterField, type TransportFilterId, type TransportOptionCatalog,
} from "./transport-filter-fields";
import { isTyreProfile, isTyreWidth, isWheelDiameter, rimBoltPatternOption, rimBoltPatterns, wheelMeasurements, wheelSizeOption, type WheelMeasurement } from "./wheel-measurements";

type TransportListing = Pick<Listing, "title" | "description" | "adType" | "formFieldValues">;
type Bounds = { min?: string; max?: string };
type TransportSelection = { categoryId: string; field: TransportFilterField; values?: string[]; bounds?: Bounds };
export type TransportOption = { value: string; label: string; count: number; makeValues?: string[] };
type FieldValue = { value: string; label: string };
export type TransportFilterOptions = Readonly<Partial<Record<TransportFilterId, readonly TransportOption[]>>>;

function cleanText(text: string) {
  return text.replace(/<[^>]+>|&nbsp;|&#160;|&#xa0;/gi, " ").replace(/&sup3;|&#179;|&#xb3;/gi, "³").trim();
}

function words(text: string) {
  return cleanText(text).toLocaleLowerCase("az").normalize("NFKD").replace(/\p{M}/gu, "")
    .replace(/ə/g, "e").replace(/ı/g, "i").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

function optionSlug(label: string) {
  return words(label).replace(/ /g, "-");
}

export function isTransportRange(field: TransportFilterField): boolean {
  return field.range !== undefined;
}

function isFreeTextChoice(field: TransportFilterField) {
  return field.kind === "model" || field.kind === "truckBody" || (field.kind === "make" && !field.options);
}

export function isTransportOption(field: TransportFilterField, value: string): boolean {
  if (field.options && Object.hasOwn(field.options, value)) return true;
  if (field.kind === "wheelSize") return wheelSizeOption(value)?.value === value;
  if (field.kind === "tyreWidth") return isTyreWidth(value);
  if (field.kind === "tyreProfile") return isTyreProfile(value);
  if (field.kind === "wheelDiameter") return isWheelDiameter(value);
  if (field.kind === "rimBoltPattern") return rimBoltPatternOption(value) !== undefined;
  if (field.kind === "make" && field.options) return !field.hasOfficialOptions && /^\d{1,8}$/.test(value);
  return isFreeTextChoice(field) && value.length <= 80
    && /^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u.test(value);
}

export function selectedTransportFilters(filters: SearchFilters, officialOptions?: TransportOptionCatalog): TransportSelection[] {
  const categoryId = filters.categoryId;
  if (!categoryId) return [];
  const selected: TransportSelection[] = [];
  for (const field of getTransportFilterFields(categoryId, officialOptions)) {
    if (field.requires && !filters.attrs?.[field.requires.id]?.includes(field.requires.value)) continue;
    if (isTransportRange(field)) {
      const bounds = filters.ranges?.[field.id];
      if (bounds?.min !== undefined || bounds?.max !== undefined) selected.push({ categoryId, field, bounds });
    } else {
      const values = filters.attrs?.[field.id]?.filter(value => isTransportOption(field, value));
      if (values?.length) selected.push({ categoryId, field, values });
    }
  }
  return selected;
}

export function withoutTransportFilters(filters: SearchFilters): SearchFilters {
  const attrs = { ...filters.attrs };
  const ranges = { ...filters.ranges };
  for (const field of getTransportFilterFields(filters.categoryId)) {
    delete attrs[field.id];
    delete ranges[field.id];
  }
  return { ...filters, attrs, ranges };
}

const makeAliases: Readonly<Record<string, readonly string[]>> = {
  mercedes: ["mercedes benz"],
  "mercedes benz": ["mercedes"],
  volkswagen: ["vw"],
  kamaz: ["камаз"],
  mtz: ["мтз"],
};

const freeMakes: Readonly<Record<string, readonly string[]>> = {
  "56": ["Bosch", "Continental", "Goodyear", "Michelin", "Pirelli", "Varta"],
  "61": ["DAF", "Ford", "GAZ", "Iveco", "Isuzu", "Kamaz", "MAN", "Mercedes-Benz", "Scania", "Volvo"],
  "62": ["Belarus", "Case IH", "John Deere", "Kubota", "Massey Ferguson", "MTZ", "New Holland", "Yanmar"],
};

function matchingMake(title: string, choices: Readonly<Record<string, string>>) {
  const normalized = words(title);
  let result: (FieldValue & { prefix: string }) | undefined;
  for (const [value, label] of Object.entries(choices)) {
    const name = words(label);
    for (const prefix of [name, ...(makeAliases[name] ?? [])]) {
      if ((!result || prefix.length > result.prefix.length) && (normalized === prefix || normalized.startsWith(`${prefix} `))) {
        result = { value, label, prefix };
      }
    }
  }
  return result;
}

function titleAfterMake(title: string, prefix: string) {
  for (const token of title.matchAll(/[\p{L}\p{N}]+/gu)) {
    const end = token.index + token[0].length;
    if (words(title.slice(0, end)) === prefix) return title.slice(end).replace(/^[-–—\s]+/u, "");
  }
  return "";
}

function titleModel(title: string, makeField: TransportFilterField | undefined): FieldValue | undefined {
  const make = makeField?.options && matchingMake(title, makeField.options);
  if (!make) return undefined;
  const rest = titleAfterMake(title, make.prefix);
  const label = rest.split(/[,;|]|\s+(?:(?:19|20)\d{2}\b|alıram\b|axtar|satılır\b|motosiklet\b|skuter\b|moped\b|hibrid\b|dizel\b|benzin\b)/iu)[0].trim();
  const value = optionSlug(label);
  if (!value || /^\d{4}$/.test(value) || label.length > 36 || value.split("-").length > 5) return undefined;
  return { value, label };
}

const categoryPatterns: Readonly<Record<number, readonly (readonly [string, RegExp])[]>> = {
  10: [
    ["4050", /\b(?:teker(?:ler\w*|i)?|sin(?:ler\w*|i)?|disk(?:ler\w*|i)?|reifen|tyres?|tires?)\b/],
    ["4047", /\b(?:ehtiyat hiss\w*|akkumulyator\w*|bamper\w*|amortizator\w*|on fara\w*)\b/],
    ["4046", /\b(?:avtomobil maqnitol\w*|avto audio|avtomobil dinamik\w*)\b/],
    ["4044", /\b(?:avto kosmetika|avtokimya|muherrik yagi|antifriz)\b/],
    ["4043", /\b(?:gps naviqator\w*|naviqator\w*)\b/],
    ["4048", /\b(?:siqnalizasiya\w*|avtomobil alarm\w*)\b/],
    ["7476", /\b(?:videoqeydiyyatci\w*|dashcam)\b/],
    ["7693", /\b(?:diaqnostika cihaz\w*|obd skaner\w*)\b/],
    ["4045", /\b(?:avto aksesuar\w*|avtomobil aksesuar\w*)\b/],
  ],
  25: [
    ["4058", /\b(?:baqqi|buggy)\b/], ["4059", /\b(?:kvadrosikl\w*|atv)\b/], ["4060", /\bmoped\w*\b/],
    ["4061", /\b(?:motosiklet\w*|yamaha mt \d+)\b/], ["46544", /\b(?:qolf kar\w*|golf cart)\b/], ["4062", /\bskuter\w*\b/],
  ],
  29: [["37787", /\b(?:yuk masini|yuk masinlari|ozubosaldan\w*)\b/], ["37786", /\b(?:qosqu\w*|yarimqosqu\w*|treyler\w*)\b/]],
  34: [
    ["7697", /\btraktor\w*\b/], ["7698", /\bkombayn\w*\b/], ["7699", /\b(?:komekci qosqu\w*|qosqu\w*)\b/],
    ["7700", /\bkultivator\w*\b/], ["7701", /\bmotoblok\w*\b/],
  ],
  22: [
    ["4065", /\bavtokran\w*\b/], ["37788", /\bbuldozer\w*\b/], ["37864", /\bcengelli yukleyici\w*\b/],
    ["37827", /\bqreyder\w*\b/], ["4068", /\bekskavator\w*\b/], ["37855", /\btikinti yukleyici\w*\b/], ["37852", /\bverdene\w*\b/],
  ],
  38: [
    ["4052", /\b(?:hidrosikl\w*|jet ski)\b/], ["4053", /\b(?:qayiq ucun ehtiyat hiss\w*|qayiq aksesuar\w*)\b/],
    ["4054", /\b(?:kater\w*|yaxta\w*)\b/], ["4055", /\b(?:muherrikli|motorlu) qayiq\w*\b/], ["4056", /\bhava qayiq\w*\b/],
  ],
};

const bodyPatterns: readonly (readonly [string, RegExp])[] = [
  ["3725", /\bsedan\b/], ["3726", /\b(?:universal|station wagon)\b/], ["3727", /\b(?:hetcbek|hatchback)\b/],
  ["3728", /\b(?:kupe|coupe)\b/], ["3729", /\b(?:rodster|roadster)\b/], ["3730", /\bmikroavtobus\b/],
  ["3731", /\b(?:pikap|pickup)\b/], ["3732", /\blimuzin\b/], ["3733", /\b(?:krosover|crossover)\b/],
  ["3734", /\b(?:miniven|minivan)\b/], ["3735", /\b(?:kabriolet|cabriolet)\b/], ["3736", /\b(?:suv|offroader)\b/],
];

const drivePatterns: readonly (readonly [string, RegExp])[] = [
  ["54985", /\b(?:arxa oturucu\w*|rwd)\b/], ["54986", /\b(?:on oturucu\w*|fwd)\b/], ["54987", /\b(?:tam oturucu\w*|awd|4wd|4x4)\b/],
];

function exclusiveMatch(text: string, patterns: readonly (readonly [string, RegExp])[]) {
  const matches = patterns.filter(([, pattern]) => pattern.test(text));
  return matches.length === 1 ? matches[0][0] : undefined;
}

function classifyCategory(field: TransportFilterField, title: string, description: string, originalTitle: string) {
  if (typeof field.id !== "number") return undefined;
  const categoryTitle = field.id === PARTS_PRODUCT_FIELD
    ? title.replace(/\b(?:eylec|tormoz) disk\w*\b/g, "ehtiyat hissesi") : title;
  const matching = exclusiveMatch(categoryTitle, categoryPatterns[field.id] ?? []);
  if (matching) return matching;
  if (field.id === PARTS_PRODUCT_FIELD && wheelMeasurements(originalTitle).sizes.length > 0) return WHEELS_PRODUCT_OPTION;
  if (field.id === 38 && /\bqayiq\w*\b/.test(title) && /\b(?:muherrik|motor) \d+ at guc\w*\b/.test(description)) return "4055";
}

function fuelValue(field: TransportFilterField, text: string) {
  if (field.id === 15 && /\b(?:plug in hibrid|phev)\b/.test(text)) return "44274";
  if (field.id === 15 && /\bdizel hibrid\b/.test(text)) return "diesel_hybrid";
  if (field.id === 15 && /\bhidrogen\b/.test(text)) return "hydrogen";
  const estimate = exclusiveMatch(text, [
    ["Benzin", /\bbenzin\b/], ["Dizel", /\bdizel\b/], ["Elektro", /\b(?:elektro|elektrik muherrik\w*|elektromobil\w*)\b/],
    ["Hibrid", /\bhibrid\b/], ["Qaz", /\b(?:qazla isley\w*|qaz muherrik\w*|lpg|cng)\b/],
  ]);
  return Object.entries(field.options ?? {}).find(([, label]) => label === estimate)?.[0];
}

function transmissionValue(text: string) {
  if (/\bdht\b/.test(text)) return "dht";
  if (/\b(?:variator|cvt)\b/.test(text)) return "7676";
  if (/\b(?:robotlasdirilmis|dct|dsg)\b/.test(text)) return "7675";
  if (/\breduktor\b/.test(text)) return "54554";
  return exclusiveMatch(text, [
    ["7673", /\b(?:mexaniki|manual) suret(?:ler)? qutu\w*\b|^mexaniki\b/],
    ["7674", /\b(?:avtomat|automatic) suret(?:ler)? qutu\w*\b|^avtomat\b/],
  ]);
}

function colorValue(field: TransportFilterField, text: string) {
  const matching = Object.entries(field.options ?? {}).filter(([, label]) => {
    const color = words(label);
    return new RegExp(`\\b(?:rengi ${color}|${color} rengli)\\b`, "u").test(text);
  });
  return matching.length === 1 ? matching[0][0] : undefined;
}

function numberValue(value: string) {
  const normalized = value.trim().replace(/(?<=\d)[ .\u00a0\u202f](?=\d{3}(?:\D|$))/gu, "").replace(",", ".");
  if (!/^\d+(?:\.\d+)?$/.test(normalized)) return undefined;
  const number = Number(normalized);
  return Number.isFinite(number) ? number : undefined;
}

function uniqueNumber(numbers: Array<number | undefined>) {
  const known = [...new Set(numbers.filter((value): value is number => value !== undefined))];
  return known.length === 1 ? known[0] : undefined;
}

function modelYear(title: string, description: string) {
  const explicit = [
    ...description.matchAll(/\b((?:19|20)\d{2}) (?:ci |cu )?il\b(?! (?:ve yuxari|ve asagi))/g),
    ...description.matchAll(/\b(?:buraxilis|istehsal) ili ((?:19|20)\d{2})\b(?! (?:ve yuxari|ve asagi|ve|qeder|arasi))/g),
  ].map(match => Number(match[1]));
  const years = [...title.matchAll(/\b((?:19|20)\d{2})\b/g)];
  if (years.length === 1 && title.slice(0, years[0].index).trim().split(/ +/).length >= 2) explicit.push(Number(years[0][1]));
  return uniqueNumber(explicit);
}

function wantedYearRange(item: TransportListing, field: TransportFilterField) {
  if (item.adType !== AD_TYPES.WANTED || typeof field.id !== "number" || item.formFieldValues?.[field.id]) return;
  const text = `${cleanText(item.title)}. ${cleanText(item.description ?? "")}`;
  const bounded = [...text.matchAll(/\b((?:19|20)\d{2})\s*[-–—]\s*((?:19|20)\d{2})\b(?!\s*(?:₼|azn\b|manat\b))/gi)];
  const limits = words(text);
  const lower = [...limits.matchAll(/\b((?:19|20)\d{2})(?: (?:ci|cu))? il ve yuxari\b/g)];
  const upper = [...limits.matchAll(/\b((?:19|20)\d{2})(?: (?:ci|cu))? il ve asagi\b/g)];
  const minimums = [...bounded, ...lower].map(match => Number(match[1]));
  const maximums = [...bounded.map(match => Number(match[2])), ...upper.map(match => Number(match[1]))];
  if (new Set(minimums).size > 1 || new Set(maximums).size > 1) return;
  const [min] = minimums;
  const [max] = maximums;
  if ((min !== undefined || max !== undefined) && (min ?? 1900) <= (max ?? 2099)) return { min: min ?? 1900, max: max ?? 2099 };
}

function mileageKm(title: string, description: string) {
  const text = `${cleanText(title)}, ${cleanText(description)}`;
  const readings = [...text.matchAll(/(?<![\d.,-])(\d+(?:[ .\u00a0\u202f]\d{3})*)\s*(?:km|kilometr)(?!\s*\/|[\p{L}\p{N}])/giu)];
  return uniqueNumber(readings.flatMap(match => {
    const prefix = text.slice(0, match.index);
    if (/\/\s*$/.test(prefix)) return [];
    const before = words(prefix.split(/[,;.!?\n]/).at(-1) ?? "");
    const after = words(text.slice(match.index + match[0].length).split(/[,;.!?\n]/)[0] ?? "");
    if (/\b(?:mesafe|sarj|batareya|seherden|doldurma)\b/.test(before) || /^(?:mesafe|uzaqliqda)\b/.test(after)) return [];
    return [numberValue(match[1])];
  }));
}

function engineCc(title: string, description: string) {
  const text = `${cleanText(title)}, ${cleanText(description)}`;
  const readings = [...text.matchAll(/(?<![\d.,-])(\d+(?:[ .,\u00a0\u202f]\d+)?)\s*(sm\s*[³3]|cc|litr|l)(?!\s*\/|[\p{L}\p{N}])/giu)];
  return uniqueNumber(readings.flatMap(match => {
    const cc = /^(?:litr|l)$/i.test(match[2])
      ? Number(match[1].replace(",", ".")) * 1000
      : numberValue(match[1]);
    return cc !== undefined && cc >= 25 && cc <= 30000 ? [Math.round(cc)] : [];
  }));
}

function readings(text: string, pattern: RegExp) {
  return [...text.matchAll(pattern)].flatMap(match => {
    const valueStart = match.index + match[0].indexOf(match[1]);
    const before = text.slice(0, valueStart);
    const after = text.slice(valueStart + match[1].length);
    if (/\d(?:[ .,\u00a0\u202f]|\s*[-–—~]\s*)$/u.test(before) || /^\s*[-–—~]\s*\d/u.test(after)) return [];
    return [numberValue(match[1])];
  });
}

function explicitRangeValue(item: TransportListing, field: TransportFilterField) {
  const title = cleanText(item.title);
  const description = cleanText(item.description ?? "");
  const text = `${title}. ${description}`;

  switch (field.kind) {
    case "workHours":
      return uniqueNumber([
        ...readings(text, /(?<![\d.,-])(\d+(?:[ .\u00a0\u202f]\d{3})*)\s*moto\s*saat(?:ı)?(?![\p{L}\p{N}])/giu),
        ...readings(text, /(?:moto\s*saat|işləmə saatı)\s*[:=]?\s*(\d+(?:[ .\u00a0\u202f]\d{3})*)(?![\d:]|[ .,\u00a0\u202f]\d)/giu),
      ]);
    case "vesselLength":
      return uniqueNumber([
        ...readings(title, /(?:qayıq|kater|yaxta|gəmi)\s*[:–—-]?\s*(\d+(?:[.,]\d+)?)\s*(?:m|metr)(?![\p{L}\p{N}])/giu),
        ...readings(description, /uzunlu(?:q|ğu)\s*[:=–—-]?\s*(\d+(?:[.,]\d+)?)\s*(?:m|metr)(?![\p{L}\p{N}])/giu),
      ]);
    case "vesselPower":
      return uniqueNumber(readings(text, /(?<![\d.,-])(\d+(?:[.,]\d+)?)\s*(?:at\s+güc(?:ündə|ü)?|a\.\s*g\.|hp)(?![\p{L}\p{N}])/giu));
    case "seatCount":
      return uniqueNumber([
        ...readings(text, /(?<![\d.,-])(\d{1,3})\s*yerlik(?![\p{L}\p{N}])/giu),
        ...readings(text, /(?:oturacaq|yer)\s+sayı\s*[:=]?\s*(\d{1,3})(?![\d:]|[.,]\d)/giu),
      ]);
  }
}

// The legacy form accepts text for measurements. Only a unit appropriate
// to this field may be stripped, and only when the whole value is one reading.
function storedMeasurement(raw: string, kind: TransportFilterField["kind"]) {
  if (kind === "year") return numberValue(raw.replace(/\s*(?:-?(?:ci|cu)\s*)?il$/iu, ""));
  if (kind === "mileage") return numberValue(raw.replace(/\s*(?:km|kilometr)$/iu, ""));
  if (kind === "engine") {
    const litres = raw.match(/^(\d+(?:[.,]\d{1,3})?)\s*(?:litr|l)$/iu);
    if (litres) return Math.round(Number(litres[1].replace(",", ".")) * 1000);
    return numberValue(raw.replace(/\s*(?:sm\s*[³3]|cc)$/iu, ""));
  }
  return numberValue(raw);
}

function rangeValue(item: TransportListing, field: TransportFilterField) {
  const raw = typeof field.id === "number" ? item.formFieldValues?.[field.id]?.toString().trim() : undefined;
  if (raw) {
    const value = storedMeasurement(raw, field.kind);
    if (field.kind === "year" && (value === undefined || !Number.isInteger(value) || value < 1900 || value > 2099)) return;
    if (field.kind === "engine" && (value === undefined || value < 25 || value > 30000)) return;
    return value;
  }
  const details = item.description ?? "";
  if (field.kind === "year") return modelYear(words(item.title), words(details));
  if (field.kind === "mileage") return mileageKm(item.title, details);
  if (field.kind === "engine") return engineCc(item.title, details);
  const value = explicitRangeValue(item, field);
  if (value === undefined || value < (field.range?.minimum ?? 0)) return;
  if (field.range?.integer && !Number.isSafeInteger(value)) return;
  return value;
}

function dumpTruck(text: string): FieldValue | undefined {
  if (/\bozubosaldan\w*\b/.test(words(text))) return { value: "ozubosaldan", label: "Özüboşaldan" };
}

function saleConditionValue(text: string, kind: "credit" | "barter") {
  const term = kind === "credit" ? "kredit(?:i)?" : "barter";
  const additional = kind === "credit" ? "(?:barter|lizinq)" : "(?:kredit(?:i)?|lizinq)";
  const clauses = cleanText(text).split(/[.!?;\n]+/).map(words);
  const unavailable = new RegExp(`\\b${term} (?:yoxdur|yox|mumkun deyil|teklif (?:edilmir|olunmur)|qebul edilmir)\\b`);
  if (clauses.some(clause => unavailable.test(clause))) return;
  const available = new RegExp(`\\b${term}(?: ve (?:ya )?${additional})? (?:mumkundur|var|movcuddur|teklif (?:edilir|olunur)|qebul olunur)\\b`);
  if (clauses.some(clause => available.test(clause))) return "1";
}

function storedChoice(raw: string, field: TransportFilterField): FieldValue | undefined {
  const aliases = field.aliases ?? {};
  const options = field.options ?? {};
  const normalized = words(raw);
  let value = Object.hasOwn(aliases, raw) ? aliases[raw] : raw;
  if (field.kind === "drive" && ["awd", "4wd", "4x4"].includes(normalized)) value = "54987";
  if (field.kind === "condition") {
    if (/^(?:true|yes|beli|yeni)$/.test(normalized)) value = "1";
    if (/^(?:false|no|xeyr|islenmis|surulmus|ikinci el)$/.test(normalized)) value = "0";
  }
  if (field.kind === "delivery") {
    const declared = declaredDelivery(raw);
    if (declared !== undefined) value = declared ? "1" : "0";
  }
  if (field.kind === "truckBody") {
    const body = dumpTruck(raw);
    if (body) return body;
  }
  const label = Object.hasOwn(options, value) ? options[value] : undefined;
  if (label) return { value, label };
  const byLabel = Object.entries(options).find(([, label]) => words(label) === normalized || (makeAliases[words(label)] ?? []).includes(normalized));
  if (byLabel) return { value: byLabel[0], label: byLabel[1] };
  if (isFreeTextChoice(field)) {
    const key = optionSlug(raw);
    if (isTransportOption(field, key)) return { value: key, label: raw };
  }
}

const equipmentPatterns: Readonly<Record<string, RegExp>> = {
  abs: /\babs (?:sistemi|var|isleyir)\b|^abs$/,
  rain: /\byagis (?:sensoru|datchiki)\b/,
  lock: /\bmerkezi (?:qapanma|kilid|qapanish)\w*\b/,
  ac: /\bkondisioner\w*\b/,
  leather: /\bderi (?:salon|oturacaq)\w*\b/,
  xenon: /\b(?:ksenon|xenon)\b/,
  rear_camera: /\barxa (?:goruntu |gorus |goruntulu )?kamera\w*\b/,
  front_camera: /\bon (?:goruntu |gorus |goruntulu )?kamera\w*\b/,
  shades: /\byan perde\w*\b/,
  ventilation: /\boturacaqlar(?:in)? (?:ventilyasiya|havalandirma|soyutma)\w*\b/,
  surround: /\b360 (?:derece )?kamera\w*\b/,
  hud: /\b(?:head up (?:displey|display)|hud)\b/,
  light: /\bisiq sensor\w*\b/,
  start_stop: /\bstart stop\b/,
  parking: /\b(?:park radar\w*|parktronik\w*)\b/,
  heating: /\b(?:oturacaqlarin isidilmesi|oturacaq isidicisi|oturacaq isitm\w*|qizdirilan oturacaqlar)\b/,
  sunroof: /\b(?:lyuk|lyuklu|sunroof)\b/,
  alloy: /\byungul lehimli disk\w*\b/,
};

function equipmentValues(item: TransportListing, field: TransportFilterField): FieldValue[] {
  if (item.adType && item.adType !== AD_TYPES.OFFER) return [];
  const clauses = cleanText([item.title, item.description].join(". ")).split(/[.!?,;\n]/).map(words);
  const denied = /\b(?:yoxdur|yox|deyil|islemir|qurasdirilmayib|olmadan|desteklemir|nasazdir)\b/;
  return Object.entries(field.options ?? {}).flatMap(([value, label]) => {
    const matches = clauses.filter(clause => equipmentPatterns[value]?.test(clause));
    return matches.length && !matches.some(clause => denied.test(clause)) ? [{ value, label }] : [];
  });
}

function choiceValue(item: TransportListing, field: TransportFilterField, categoryId: string, fields: readonly TransportFilterField[]): FieldValue | undefined {
  const requirement = field.requires;
  if (requirement) {
    const parent = fields.find(candidate => candidate.id === requirement.id);
    if (!parent || choiceValue(item, parent, categoryId, fields)?.value !== requirement.value) return;
  }
  if ((field.kind === "delivery" || field.kind === "credit" || field.kind === "barter") && item.adType && item.adType !== AD_TYPES.OFFER) return;
  const raw = typeof field.id === "number" ? item.formFieldValues?.[field.id]?.toString().trim() : undefined;
  if (raw) return storedChoice(raw, field);
  const title = words(item.title);
  const details = words(item.description ?? "");
  const text = `${title} ${details}`;
  let value: string | undefined;
  switch (field.kind) {
    case "intent": value = item.adType; break;
    case "make": {
      const choices = field.options ?? Object.fromEntries((freeMakes[categoryId] ?? []).map(make => [optionSlug(make), make]));
      return matchingMake(item.title, choices);
    }
    case "model": {
      const makeField = fields.find(candidate => candidate.kind === "make");
      const rawMake = typeof makeField?.id === "number" ? item.formFieldValues?.[makeField.id]?.toString().trim() : undefined;
      if (rawMake && makeField?.options) {
        const offeredMake = storedChoice(rawMake, makeField);
        if (!offeredMake || matchingMake(item.title, makeField.options)?.value !== offeredMake.value) return undefined;
      }
      return titleModel(item.title, makeField);
    }
    case "truckBody": return dumpTruck(item.title);
    case "delivery": {
      const available = describedDelivery(item.title, item.description ?? "");
      if (available !== undefined) value = available ? "1" : "0";
      break;
    }
    case "credit":
    case "barter": value = saleConditionValue(`${item.title}. ${item.description ?? ""}`, field.kind); break;
    case "category": value = classifyCategory(field, title, details, cleanText(item.title)); break;
    case "fuel": value = fuelValue(field, text); break;
    case "transmission": value = transmissionValue(details) ?? transmissionValue(title); break;
    case "body": value = /\bsuv kupe\b/.test(text) ? "48626" : exclusiveMatch(text, bodyPatterns); break;
    case "drive": value = exclusiveMatch(text, drivePatterns); break;
    case "driveSystem": {
      // 4x4 or the generic “Tam” is not enough to distinguish the two systems.
      const drive = fields.find(candidate => candidate.kind === "drive");
      if (!drive || choiceValue(item, drive, categoryId, fields)?.value !== "54987") return;
      const evidence = words([text, item.formFieldValues?.[19]].join(" "));
      if (/\b(?:awd|4wd) (?:deyil|yoxdur|yox)\b/.test(evidence)) return;
      value = exclusiveMatch(evidence, [["awd", /\bawd\b/], ["4wd", /\b4wd\b/]]);
      break;
    }
    case "accident":
      if (item.adType && item.adType !== AD_TYPES.OFFER) return;
      if (/\b(?:qezali|vurulub|qezaya dusub|vurugu var)\b(?! deyil)/.test(text) && !/\b(?:qezasiz|vurugu yoxdur|qezaya dusmeyib)\b/.test(text)) value = "damaged";
      if (/\b(?:vurugu yoxdur|vurugu yoxdu|qezasiz|qezaya dusmeyib)\b/.test(text)
        && !/\b(?:vurugu var|qezaya dusub|qezali|qezasiz deyil|vurulub)\b/.test(text)) value = "clean";
      break;
    case "paint":
      if (item.adType && item.adType !== AD_TYPES.OFFER) return;
      if (/\b(?:renglenmeyib|boyanmayib|zavod boyasindadir)\b/.test(text)
        && !/\b(?:renglenib|boyanib|boyali|reng deyib|boyasi var|renglenmeyib demek olmaz)\b/.test(text)) value = "original";
      break;
    case "color": value = colorValue(field, text); break;
    case "condition": {
      const newItem = /\b(?:tam yeni|surulmeyib|istifade olunmayib)\b/.test(title) || /^(?:yenidir|istifade olunmayib)\b/.test(details);
      const hours = fields.find(candidate => candidate.kind === "workHours");
      const usedItem = /\b(?:ikinci el|islenmis|surulmus|istifade olunub)\b/.test(text)
        || (categoryId === "56" && /\b\d+ movsum islenib\b/.test(details))
        || (mileageKm(item.title, item.description ?? "") ?? 0) > 0
        || (hours !== undefined && (rangeValue(item, hours) ?? 0) > 0);
      if (newItem !== usedItem) value = newItem ? "1" : "0";
      break;
    }
  }
  const label = value === undefined ? undefined : field.options?.[value];
  return value !== undefined && label !== undefined ? { value, label } : undefined;
}

function isWheelMeasurement(field: TransportFilterField) {
  return field.kind === "wheelSize" || field.kind === "tyreWidth" || field.kind === "tyreProfile" || field.kind === "wheelDiameter";
}

function isWheelField(field: TransportFilterField) {
  return isWheelMeasurement(field) || field.kind === "wheelKind" || field.kind === "rimBoltPattern" || field.kind === "tireSeason";
}

function tyreSeason(title: string, details: string) {
  const text = `${words(title)} ${words(details)}`;
  const tyreMention = /\b(?:sin|teker|tyre|tire)/;
  if (!tyreMention.test(text) && !wheelMeasurements(title).sizes.some(size => size.tyre)) return undefined;

  if (/\b(?:4 fesil|dord fesil|butun fesiller|all seasons?|all weather)\b/.test(text)) return "all-season";
  const namedSeason = exclusiveMatch(words(title), [
    ["winter", /\b(?:qis|qisliq|winter)\b/],
    ["summer", /\b(?:yay|yayliq|summer)\b/],
  ]);
  return namedSeason ?? exclusiveMatch(words(details), [
    ["winter", /\b(?:qis|qisliq|winter) (?:sin\w*|teker\w*|tyres?|tires?)\b/],
    ["summer", /\b(?:yay|yayliq|summer) (?:sin\w*|teker\w*|tyres?|tires?)\b/],
  ]);
}

function wheelKind(title: string, description: string, measurements: readonly WheelMeasurement[], fields: readonly TransportFilterField[]) {
  const field = fields.find(item => item.kind === "wheelKind");
  if (field?.options) {
    const lines = description.split("\n").map(line => line.trim());
    const choice = Object.entries(field.options).find(([, name]) => lines.includes(field.label + ": " + name));
    if (choice) return choice[0];
  }
  const text = words(title);
  if (/\b(?:disk|teker) (?:qapag|qapaq|kalpak)\w*\b/.test(text)) return "cover";
  if (/\b(?:disk|teker|sin) (?:bolt|ventil|sensor|qayka|zencir|domkrat|baski sensor)\w*\b/.test(text)) return "accessory";
  if (/\b(?:eylec|tormoz) disk\w*\b/.test(text)) return;
  const rim = /\bdisk(?:ler\w*|i|li)?\b/.test(text);
  const tyre = /\b(?:sin(?:ler\w*|i|li)?|reifen|tyres?|tires?)\b/.test(text);
  if ((rim && tyre) || /\bteker(?:ler\w*|i)?\b/.test(text)) return "wheel";
  if (rim) return "rim";
  if (tyre || measurements.some(size => size.tyre)) return "tyre";
}

function wheelProfile(item: TransportListing, categoryId: string, fields: readonly TransportFilterField[]) {
  const product = fields.find(field => field.id === PARTS_PRODUCT_FIELD);
  if (!product || choiceValue(item, product, categoryId, fields)?.value !== WHEELS_PRODUCT_OPTION) return undefined;
  const title = cleanText(item.title);
  const description = cleanText(item.description ?? "");
  const dimensions = wheelMeasurements(`${title}\n${description}`);
  return {
    ...dimensions,
    kind: wheelKind(title, description, dimensions.measurements, fields),
    boltPatterns: rimBoltPatterns(title, description),
    season: tyreSeason(title, description),
  };
}

function measurementValue(size: WheelMeasurement, field: TransportFilterField) {
  switch (field.kind) {
    case "wheelSize": return size.value;
    case "tyreWidth": return size.tyre?.width;
    case "tyreProfile": return size.tyre?.profile;
    case "wheelDiameter": return size.diameter;
  }
}

function wheelOptions(field: TransportFilterField, profile: ReturnType<typeof wheelProfile>): FieldValue[] {
  if (!profile) return [];
  if (field.kind === "wheelSize") return profile.sizes;
  if (field.kind === "wheelDiameter") return profile.diameters.map(value => ({ value, label: `${value}″` }));
  if (field.kind === "rimBoltPattern") return profile.boltPatterns;
  if (field.kind === "tyreWidth" || field.kind === "tyreProfile") {
    const values = new Set(profile.measurements.map(size => measurementValue(size, field)));
    const unit = field.kind === "tyreWidth" ? " mm" : "%";
    return [...values].flatMap(value => value === undefined ? [] : [{ value, label: `${value}${unit}` }]);
  }
  const value = field.kind === "wheelKind" ? profile.kind : profile.season;
  const label = value && field.options?.[value];
  return value && label ? [{ value, label }] : [];
}

function matchesWheelMeasurements(profile: ReturnType<typeof wheelProfile>, selected: readonly TransportSelection[], bolt?: TransportSelection) {
  if (!selected.length && !bolt) return true;
  if (!profile) return false;
  if (bolt && !profile.boltPatterns.some(pattern => bolt.values?.includes(pattern.value))) return false;
  if (!selected.length) return true;
  // A bolt pattern can be associated with a listed diameter only when both are unambiguous.
  if (bolt && (profile.boltPatterns.length !== 1 || profile.diameters.length !== 1)) return false;

  const [first] = selected;
  // A standalone diameter does not describe a complete tyre or rim size.
  if (selected.length === 1 && first.field.kind === "wheelDiameter") {
    return profile.diameters.some(diameter => first.values?.includes(diameter));
  }
  return profile.measurements.some(size => (!bolt || (!size.tyre && profile.sizes.length === 1)) && selected.every(({ field, values }) => {
    const measurement = measurementValue(size, field);
    return measurement !== undefined && values?.includes(measurement);
  }));
}

export function transportMatches(item: TransportListing, selected: readonly TransportSelection[], officialOptions?: TransportOptionCatalog): boolean {
  if (!selected.length) return true;
  const categoryId = selected[0].categoryId;
  const fields = getTransportFilterFields(categoryId, officialOptions);
  const profile = selected.some(({ field }) => isWheelField(field)) ? wheelProfile(item, categoryId, fields) : undefined;
  const measurements = selected.filter(({ field }) => isWheelMeasurement(field));
  const bolt = selected.find(({ field }) => field.kind === "rimBoltPattern");
  if (!matchesWheelMeasurements(profile, measurements, bolt)) return false;
  return selected.every(({ field, bounds, values }) => {
    if (isWheelMeasurement(field) || field.kind === "rimBoltPattern") return true;
    if (bounds) {
      const requestedYears = field.kind === "year" ? wantedYearRange(item, field) : undefined;
      if (requestedYears) return requestedYears.max >= Number(bounds.min ?? 0) && requestedYears.min <= Number(bounds.max ?? Infinity);
      const value = rangeValue(item, field);
      return value !== undefined && value >= Number(bounds.min ?? 0) && value <= Number(bounds.max ?? Infinity);
    }
    if (field.kind === "wheelKind") return profile?.kind !== undefined && Boolean(values?.includes(profile.kind));
    if (field.kind === "tireSeason") return profile?.season !== undefined && Boolean(values?.includes(profile.season));
    if (field.kind === "equipment") return equipmentValues(item, field).some(choice => values?.includes(choice.value));
    const choice = choiceValue(item, field, categoryId, fields);
    return choice !== undefined && Boolean(values?.includes(choice.value));
  });
}

export function transportFilterOptions(categoryId: string | undefined, items: readonly TransportListing[], officialOptions?: TransportOptionCatalog): TransportFilterOptions {
  if (!categoryId) return {};
  const fields = getTransportFilterFields(categoryId, officialOptions);
  const makeField = fields.find(field => field.kind === "make");
  const options: Partial<Record<TransportFilterId, TransportOption[]>> = {};
  const wheelProfiles = fields.some(isWheelField) ? items.map(item => wheelProfile(item, categoryId, fields)) : [];
  for (const field of fields) {
    if (isTransportRange(field)) continue;
    const counts = new Map<string, TransportOption>();
    if (isWheelField(field)) {
      for (const profile of wheelProfiles) {
        for (const choice of wheelOptions(field, profile)) {
          counts.set(choice.value, { ...choice, count: (counts.get(choice.value)?.count ?? 0) + 1 });
        }
      }
    } else {
      for (const item of items) {
        if (field.kind === "equipment") {
          for (const choice of equipmentValues(item, field)) {
            counts.set(choice.value, { ...choice, count: (counts.get(choice.value)?.count ?? 0) + 1 });
          }
          continue;
        }
        const choice = choiceValue(item, field, categoryId, fields);
        if (!choice) continue;
        const current = counts.get(choice.value);
        const count = (current?.count ?? 0) + 1;
        if (field.kind === "model" && makeField) {
          const make = choiceValue(item, makeField, categoryId, fields);
          const makeValues = new Set(current?.makeValues);
          if (make) makeValues.add(make.value);
          counts.set(choice.value, { ...choice, count, makeValues: [...makeValues] });
        } else {
          counts.set(choice.value, { ...choice, count });
        }
      }
    }
    // The published subtype choices should remain available even when the current inventory is sparse.
    const hasFixedChoices = field.kind === "condition" || field.kind === "delivery" || field.kind === "fuel" || field.kind === "intent" || field.kind === "category" || field.kind === "wheelKind" || field.kind === "tireSeason"
      || (categoryId === TRANSPORT_CARS_CATEGORY && field.kind !== "model");
    if (hasFixedChoices) {
      for (const [value, label] of Object.entries(field.options ?? {})) {
        if (!counts.has(value)) counts.set(value, { value, label, count: 0 });
      }
    }
    if (counts.size) options[field.id] = [...counts.values()].sort((a, b) => Number(b.count > 0) - Number(a.count > 0) || a.label.localeCompare(b.label, "az", { numeric: true }));
  }
  return options;
}
