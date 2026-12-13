import type { Listing } from "@/features/listings/data";
import type { SearchFilters } from "./api";
import { getTransportFilterFields, TRANSPORT_CARS_CATEGORY, type TransportFilterField, type TransportOptionCatalog } from "./transport-filter-fields";

type TransportListing = Pick<Listing, "title" | "description"> & { formFieldValues?: Record<number, string | number> };
type Bounds = { min?: string; max?: string };
type TransportSelection = { categoryId: string; field: TransportFilterField; values?: string[]; bounds?: Bounds };
export type TransportOption = { value: string; label: string; count: number; makeValues?: string[] };
type FieldValue = { value: string; label: string };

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
  return field.kind === "year" || field.kind === "mileage" || field.kind === "engine";
}

export function isTransportOption(field: TransportFilterField, value: string): boolean {
  if (field.options && Object.hasOwn(field.options, value)) return true;
  if (field.kind === "make" && field.options) return !field.hasOfficialOptions && /^\d{1,8}$/.test(value);
  return (field.kind === "make" || field.kind === "model") && value.length <= 80
    && /^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u.test(value);
}

export function selectedTransportFilters(filters: SearchFilters, officialOptions?: TransportOptionCatalog): TransportSelection[] {
  const categoryId = filters.categoryId;
  if (!categoryId) return [];
  const selected: TransportSelection[] = [];
  for (const field of getTransportFilterFields(categoryId, officialOptions)) {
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
    ["4050", /\b(?:teker(?:ler\w*)?|sin(?:ler\w*)?|disk(?:ler\w*)?|reifen|tyres?|tires?)\b/],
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

function classifyCategory(field: TransportFilterField, title: string, description: string) {
  const matching = exclusiveMatch(title, categoryPatterns[field.id] ?? []);
  if (matching) return matching;
  if (field.id === 38 && /\bqayiq\w*\b/.test(title) && /\b(?:muherrik|motor) \d+ at guc\w*\b/.test(description)) return "4055";
}

function fuelValue(field: TransportFilterField, text: string) {
  if (field.id === 15 && /\b(?:plug in hibrid|phev)\b/.test(text)) return "44274";
  const estimate = exclusiveMatch(text, [
    ["Benzin", /\bbenzin\b/], ["Dizel", /\bdizel\b/], ["Elektro", /\b(?:elektro|elektrik muherrik\w*|elektromobil\w*)\b/],
    ["Hibrid", /\bhibrid\b/], ["Qaz", /\b(?:qazla isley\w*|qaz muherrik\w*|lpg|cng)\b/],
  ]);
  return Object.entries(field.options ?? {}).find(([, label]) => label === estimate)?.[0];
}

function transmissionValue(text: string) {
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

function rangeValue(item: TransportListing, field: TransportFilterField) {
  const raw = item.formFieldValues?.[field.id]?.toString().trim();
  if (raw) {
    const value = numberValue(raw);
    if (field.kind === "year" && (value === undefined || !Number.isInteger(value) || value < 1900 || value > 2099)) return;
    if (field.kind === "engine" && (value === undefined || value < 25 || value > 30000)) return;
    return value;
  }
  const details = item.description ?? "";
  if (field.kind === "year") return modelYear(words(item.title), words(details));
  if (field.kind === "mileage") return mileageKm(item.title, details);
  if (field.kind === "engine") return engineCc(item.title, details);
}

function storedChoice(raw: string, field: TransportFilterField): FieldValue | undefined {
  const aliases = field.aliases ?? {};
  const options = field.options ?? {};
  const normalized = words(raw);
  let value = Object.hasOwn(aliases, raw) ? aliases[raw] : raw;
  if (field.kind === "condition") {
    if (/^(?:true|yes|beli|yeni)$/.test(normalized)) value = "1";
    if (/^(?:false|no|xeyr|islenmis|surulmus|ikinci el)$/.test(normalized)) value = "0";
  }
  const label = Object.hasOwn(options, value) ? options[value] : undefined;
  if (label) return { value, label };
  const byLabel = Object.entries(options).find(([, label]) => words(label) === normalized || (makeAliases[words(label)] ?? []).includes(normalized));
  if (byLabel) return { value: byLabel[0], label: byLabel[1] };
  if ((field.kind === "make" && !field.options) || field.kind === "model") {
    const key = optionSlug(raw);
    if (isTransportOption(field, key)) return { value: key, label: raw };
  }
}

function choiceValue(item: TransportListing, field: TransportFilterField, categoryId: string, fields: readonly TransportFilterField[]): FieldValue | undefined {
  const raw = item.formFieldValues?.[field.id]?.toString().trim();
  if (raw) return storedChoice(raw, field);
  const title = words(item.title);
  const details = words(item.description ?? "");
  const text = `${title} ${details}`;
  let value: string | undefined;
  switch (field.kind) {
    case "make": {
      const choices = field.options ?? Object.fromEntries((freeMakes[categoryId] ?? []).map(make => [optionSlug(make), make]));
      return matchingMake(item.title, choices);
    }
    case "model": {
      const makeField = fields.find(candidate => candidate.kind === "make");
      const rawMake = makeField && item.formFieldValues?.[makeField.id]?.toString().trim();
      if (rawMake && makeField?.options) {
        const offeredMake = storedChoice(rawMake, makeField);
        if (!offeredMake || matchingMake(item.title, makeField.options)?.value !== offeredMake.value) return undefined;
      }
      return titleModel(item.title, makeField);
    }
    case "category": value = classifyCategory(field, title, details); break;
    case "fuel": value = fuelValue(field, text); break;
    case "transmission": value = transmissionValue(details) ?? transmissionValue(title); break;
    case "body": value = /\bsuv kupe\b/.test(text) ? "48626" : exclusiveMatch(text, bodyPatterns); break;
    case "drive": value = exclusiveMatch(text, drivePatterns); break;
    case "color": value = colorValue(field, text); break;
    case "condition": {
      const newItem = /\b(?:tam yeni|surulmeyib|istifade olunmayib)\b/.test(title) || /^(?:yenidir|istifade olunmayib)\b/.test(details);
      const usedItem = /\b(?:ikinci el|islenmis|surulmus|istifade olunub)\b/.test(text)
        || (categoryId === "56" && /\b\d+ movsum islenib\b/.test(details))
        || (mileageKm(item.title, item.description ?? "") ?? 0) > 0;
      if (newItem !== usedItem) value = newItem ? "1" : "0";
      break;
    }
  }
  const label = value === undefined ? undefined : field.options?.[value];
  return value !== undefined && label !== undefined ? { value, label } : undefined;
}

export function transportMatches(item: TransportListing, selected: readonly TransportSelection[], officialOptions?: TransportOptionCatalog): boolean {
  if (!selected.length) return true;
  const fields = getTransportFilterFields(selected[0].categoryId, officialOptions);
  return selected.every(({ categoryId, field, bounds, values }) => {
    if (bounds) {
      const value = rangeValue(item, field);
      return value !== undefined && value >= Number(bounds.min ?? 0) && value <= Number(bounds.max ?? Infinity);
    }
    const choice = choiceValue(item, field, categoryId, fields);
    return choice !== undefined && Boolean(values?.includes(choice.value));
  });
}

export function transportFilterOptions(categoryId: string | undefined, items: readonly TransportListing[], officialOptions?: TransportOptionCatalog): Record<number, TransportOption[]> {
  if (!categoryId) return {};
  const fields = getTransportFilterFields(categoryId, officialOptions);
  const makeField = fields.find(field => field.kind === "make");
  const options: Record<number, TransportOption[]> = {};
  for (const field of fields) {
    if (isTransportRange(field)) continue;
    const counts = new Map<string, TransportOption>();
    for (const item of items) {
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
    if (categoryId === TRANSPORT_CARS_CATEGORY && field.kind !== "model") {
      for (const [value, label] of Object.entries(field.options ?? {})) {
        if (!counts.has(value)) counts.set(value, { value, label, count: 0 });
      }
    }
    if (counts.size) options[field.id] = [...counts.values()].sort((a, b) => Number(b.count > 0) - Number(a.count > 0) || a.label.localeCompare(b.label, "az", { numeric: true }));
  }
  return options;
}
