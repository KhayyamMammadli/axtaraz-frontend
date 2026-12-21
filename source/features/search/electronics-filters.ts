import type { Listing } from "@/features/listings/data";
import type { ListingFieldOption } from "@/features/listings/edit-api";
import { AD_TYPES } from "@/features/listings/ad-types";
import type { SearchFilters } from "./api";
import { AUDIO_VIDEO_CATEGORY } from "./audio-product-types";
import { laptopGraphics, laptopProcessor, laptopProcessorLabel, laptopScreenSize } from "./laptop-specs";
import { PHONE_CATEGORY, PHONE_STORAGE_FIELD, SIM_CARD_FIELD, TABLET_CATEGORY, noSim, phoneCondition, phoneMemory, phoneModelName, publishedPhoneRam } from "./phone-specs";
import { MOBILE_NUMBERS_CATEGORY, MOBILE_OPERATOR_FIELD } from "@/features/listings/mobile-numbers";
import { declaredDelivery, describedDelivery } from "./listing-delivery";
import {
  accessoryConnection, cameraSystem, computerUsage, consolePlatform, duplexPrinting, monitorPanel, monitorRefresh,
  printerType, tabletConnection, tabletModel, watchModel, watchSize, wifiStandard,
} from "./electronics-specialties";
import {
  audioConnection, nativeAudioConnection, nativeTelevisionPanel, nativeTelevisionResolution, nativeTelevisionScreen,
  nativeTelevisionSmart, televisionPanel, televisionProductType, televisionResolution, televisionScreen, televisionSmart,
} from "./media-electronics-specs";

type Device = Pick<Listing, "title" | "description" | "formFieldValues" | "audioTypeFieldValue" | "adType">;
type Evidence = { title: string; description: string; item: Device; phoneBrand?: string };
type Field = {
  id: string;
  label: string;
  native?: number;
  advanced?: boolean;
  choices?: readonly string[];
  read: (evidence: Evidence) => string[];
  readNative?: (text: string, evidence: Evidence) => string[];
  display?: (value: string) => string;
};

const clean = (text: string) => text.trim().normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase()
  .replace(/ı/g, "i").replace(/ə/g, "e").replace(/[‘’]/g, "'");
const slug = (label: string) => clean(label).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const found = (value: string | undefined) => value ? [value] : [];
const named = (text: string, choices: readonly (readonly [string, RegExp])[]) =>
  choices.filter(([, pattern]) => pattern.test(text)).map(([label]) => label);
const listed = (text: string, choices: readonly string[]) => choices.filter(label =>
  new RegExp(`(?:^|[^a-z0-9])${clean(label).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?=$|[^a-z0-9])`).test(text));

const deviceBrands: readonly (readonly [string, RegExp])[] = [
  ["Apple", /\b(?:apple|iphone|macbook|ipad|airpods?)\b/], ["Samsung", /\bsamsung\b|\bgalaxy (?:[saz]\s*\d|tab|watch|buds)/],
  ["Xiaomi", /\b(?:xiaomi|redmi|poco)\b/], ["ASUS", /\basus\b/], ["LG", /\blg\b/],
  ["HP", /\bhp\b|\blaserjet\b/], ["Lenovo", /\b(?:lenovo|thinkpad)\b/], ["Dell", /\bdell\b/],
  ["JBL", /\bjbl\b/], ["Sony", /\bsony\b/], ["Canon", /\bcanon\b/], ["Nikon", /\bnikon\b/],
  ["Logitech", /\blogitech\b/], ["TP-Link", /\btp[ -]?link\b/],
];
const otherBrands = ["Acer", "Alienware", "Bose", "Google", "Honor", "Huawei", "MSI", "Motorola", "Nokia", "Nothing", "OnePlus", "OPPO", "Panasonic", "Philips", "Realme", "Sennheiser", "TCL", "Toshiba", "Vivo", "ZTE"];
const brands = (text: string) => [...named(text, deviceBrands), ...listed(text, otherBrands)];
const brand = (native?: number): Field => ({
  id: "el_brand", label: "Marka", native,
  read: ({ title }) => brands(title),
  readNative: text => {
    const recognized = brands(clean(text));
    return recognized.length ? recognized : found(text);
  },
});

function amountLabel(number: string, unit = "GB") {
  const value = Number(number.replace(",", "."));
  return value > 0 && value <= 16000 ? `${value} ${unit.toUpperCase()}` : undefined;
}

function capacity(text: string, expression: RegExp) {
  const match = text.match(expression);
  return match ? amountLabel(match[1], match[2]) : undefined;
}

const capacityOnly = (text: string) => found(capacity(clean(text), /^\s*(\d+(?:[.,]\d+)?)\s*(gb|tb)?\s*$/));

const memoryPair = /\b(\d{1,3})\s*\/\s*(\d{1,4}(?:[.,]\d+)?)\s*(gb|tb)?(?=\W|$)/;
function storageValue({ title, description }: Evidence, kind: "mobile" | "computer" | "gaming") {
  const text = `${title}. ${description}`;
  const pair = kind === "gaming" ? null : text.match(memoryPair);
  if (pair && Number(pair[1]) <= 128 && (pair[3] || Number(pair[2]) >= 32)) return amountLabel(pair[2], pair[3] ?? "GB");
  if (kind !== "computer") return capacity(text, /\b(\d+(?:[.,]\d+)?)\s*(gb|tb)\b(?!\s*ram\b)/);
  return capacity(text, /\b(\d+(?:[.,]\d+)?)\s*(gb|tb)\s*(?:ssd|hdd|nvme)\b/)
    ?? capacity(text, /\b(?:ssd|hdd|nvme)\s*:?\s*(\d+(?:[.,]\d+)?)\s*(gb|tb)\b/);
}

const storage = (kind: "mobile" | "computer" | "gaming", native?: number): Field => ({
  id: "el_storage", label: "Yaddaş", native,
  read: evidence => found(storageValue(evidence, kind)),
  readNative: capacityOnly,
});
const ram: Field = {
  id: "el_ram", label: "RAM", advanced: true,
  read: ({ title, description }) => {
    const text = `${title}. ${description}`;
    const pair = text.match(memoryPair);
    if (pair && Number(pair[1]) <= 128 && (pair[3] || Number(pair[2]) >= 32)) return found(amountLabel(pair[1], "GB"));
    return found(capacity(text, /\b(\d{1,3})\s*(gb)\s*ram\b/) ?? capacity(text, /\bram\s*:?\s*(\d{1,3})\s*(gb)\b/));
  },
};

const conditions: Readonly<Record<string, string>> = { "1": "Yeni", yes: "Yeni", true: "Yeni", yeni: "Yeni", "0": "İşlənmiş", no: "İşlənmiş", false: "İşlənmiş", islenmis: "İşlənmiş" };
const condition: Field = {
  id: "el_condition", label: "Vəziyyət", native: 8, advanced: true,
  read: ({ title, description }) => {
    const text = `${title}. ${description}`;
    const used = /\b(?:islenmis|islenib|istifade olunub|ikinci el)\b/.test(text);
    const fresh = /\b(?:yenidir|tam yeni|hec islenmeyib|acilmamis qutu)\b/.test(text);
    return used ? (fresh ? [] : ["İşlənmiş"]) : fresh ? ["Yeni"] : [];
  },
  readNative: text => found(conditions[clean(text)]),
};

function deliveryLabel(available: boolean | undefined) {
  return available === undefined ? [] : [available ? "Var" : "Yoxdur"];
}

const delivery: Field = {
  id: "el_delivery", label: "Çatdırılma", native: 9, advanced: true, choices: ["Var", "Yoxdur"],
  read: ({ item }) => deliveryLabel(describedDelivery(item.title, item.description ?? "")),
  readNative: value => deliveryLabel(declaredDelivery(value)),
};

const phoneBrand = brand(41);
const phoneModel: Field = {
  id: "el_model", label: "Model", native: 13,
  read: ({ title }) => found(phoneModelName(title)),
  readNative: (text, { phoneBrand }) => {
    const model = clean(text);
    const prefix = phoneBrand === "Apple" ? "iphone" : phoneBrand === "Samsung" ? "galaxy" : phoneBrand === "Xiaomi" ? "redmi" : undefined;
    return found(phoneModelName(model) ?? (prefix && phoneModelName(`${prefix} ${model}`)) ?? text);
  },
};
const phoneConditionField: Field = {
  ...condition,
  advanced: false,
  read: ({ title, description }) => found(phoneCondition(`${title}. ${description}`)),
  readNative: text => found(conditions[clean(text)] ?? phoneCondition(clean(text))),
};

function productType(native: number, choices: readonly (readonly [string, RegExp])[]): Field {
  return {
    id: "el_type", label: "Məhsul növü", native,
    read: ({ title }) => {
      const matches = named(title, choices);
      return matches.length === 1 ? matches : [];
    },
  };
}

const screen: Field = {
  id: "el_screen", label: "Diaqonal", native: 58,
  read: ({ title }) => {
    if (/\d\s*[-–—]\s*\d+\s*(?:"|″|duym)/.test(title)) return [];
    const value = title.match(/\b(\d{2,3}(?:[.,]\d+)?)\s*(?:"|″|duym\b)/);
    return value ? found(`${value[1].replace(",", ".")}″`) : [];
  },
  readNative: text => {
    const value = clean(text).match(/^(\d{2,3}(?:[.,]\d+)?)\s*(?:"|″|duym)?$/);
    return value ? found(`${value[1].replace(",", ".")}″`) : [];
  },
};
const cpu: Field = {
  id: "el_cpu", label: "Prosessor", advanced: true,
  read: ({ title }) => {
    const value = title.match(/\b(?:intel\s+)?(?:core\s+)?(i[3579])(?:\s*[- ]\s*\d{4,5}[a-z]{0,2})?\b/)
      ?? title.match(/\b(ryzen\s+[3579])\b/)
      ?? title.match(/\bmacbook\b.*?\b(m[1-5](?:\s+(?:pro|max|ultra))?)\b/);
    return found(value?.[1].replace(/^ryzen/, "Ryzen").replace(/^m(?=\d)/, "M"));
  },
};
const gpu: Field = {
  id: "el_gpu", label: "Videokart", advanced: true,
  read: ({ title }) => {
    const value = title.match(/\b((?:rtx|gtx)\s?\d{4}(?:\s+ti)?|rx\s?\d{4}(?:\s+xt)?)\b/);
    return found(value?.[1].toUpperCase().replace(/([A-Z])(\d)/, "$1 $2"));
  },
};
const tvPanel: Field = {
  id: "el_panel", label: "Ekran növü", native: 56, advanced: true,
  read: televisionPanel, readNative: nativeTelevisionPanel,
};
const resolution: Field = {
  id: "el_resolution", label: "Ekran icazəsi", native: 57, advanced: true,
  read: ({ title, description }) => {
    const text = `${title}. ${description}`;
    const choice = ["8K", "4K", "2K", "Full HD", "HD"].find(label => listed(text, [label]).length);
    return found(choice);
  },
};
const smart: Field = {
  id: "el_smart", label: "Smart TV", native: 59, advanced: true,
  read: televisionSmart, readNative: nativeTelevisionSmart,
};
const tvType: Field = { id: "el_type", label: "Məhsul növü", native: 55, read: televisionProductType };
export const TV_CATEGORY = "72";
export const LAPTOP_CATEGORY = "69";
export const ELECTRONICS_ROOT_CATEGORY = "2";
export const televisionFields = new Set(["el_screen", "el_panel", "el_resolution", "el_smart"]);

const declared = (id: string, label: string, native: number): Field => ({ id, label, native, advanced: true, read: () => [] });
// SIM is a free-text field in the phone and tablet forms. A numeric entry
// here is a count, not a select-option ID.
const simCard: Field = {
  ...declared("el_sim", "SIM-kart", SIM_CARD_FIELD),
  readNative: value => {
    if (noSim.test(clean(value))) return ["Yoxdur"];
    if (/^[12]$/.test(value)) return [value + " SIM"];
    return /^\d+$/.test(value) ? [] : [value];
  },
};

const connection: Field = {
  id: "el_connection", label: "Qoşulma", native: 47, advanced: true,
  read: audioConnection, readNative: nativeAudioConnection,
};
const model = (native: number, read: Field["read"]): Field => ({ id: "el_model", label: "Model", native, read });
const electronicsFields: Record<string, readonly Field[]> = {
  [PHONE_CATEGORY]: [
    phoneBrand, phoneModel, storage("mobile", PHONE_STORAGE_FIELD), { ...ram, advanced: false }, phoneConditionField,
    declared("el_color", "Rəng", 42), simCard,
  ],
  [LAPTOP_CATEGORY]: [
    brand(50), storage("computer"), { ...ram, advanced: false },
    { ...cpu, read: laptopProcessor, display: laptopProcessorLabel },
    { id: "el_cpucode", label: "Prosessor kodu", advanced: true, read: ({ title, description }) => {
      const code = (title + " " + description).match(/\b(?:i[3579][- ]?\d{4,5}[a-z]{0,3}|ryzen [3579] \d{4,5}[a-z]{0,3})\b/i)?.[0];
      return found(code?.toUpperCase().replace(/^I([3579])[- ]?/, "i$1-").replace(/^RYZEN/, "Ryzen"));
    } },
    { ...gpu, read: laptopGraphics },
    { id: "el_screen", label: "Ekran ölçüsü", advanced: true, read: laptopScreenSize },
    condition,
  ],
  "70": [
    { ...productType(51, [["Konsollar üçün oyunlar", /\boyunlar(?:i)?\b/], ["Oyun konsolları", /\b(?:playstation|xbox|nintendo|konsol)\b(?!.*\boyunlar(?:i)?\b)/]]), label: "Məhsul kateqoriyası" },
    { id: "el_platform", label: "Platforma", read: consolePlatform }, storage("gaming", 52),
    declared("el_subtype", "Məhsul növü", 46),
  ],
  [TV_CATEGORY]: [
    tvType, brand(35), { ...screen, read: televisionScreen, readNative: nativeTelevisionScreen },
    tvPanel, { ...resolution, read: televisionResolution, readNative: nativeTelevisionResolution }, smart, condition,
  ],
  [AUDIO_VIDEO_CATEGORY]: [brand(35), condition, connection, declared("el_subtype", "Məhsul növü", 46)],
  "75": [
    productType(62, [["Fotoaparatlar", /\b(?:kamera|fotoaparat|fotokamera|dslr)\b/], ["Linzalar", /\b(?:linza|obyektiv)\b/], ["Teleskoplar", /\bteleskop\b/]]),
    brand(), { id: "el_camerasystem", label: "Kamera sistemi", read: cameraSystem }, condition,
  ],
  "76": [
    productType(63, [["Smart saatlar", /\b(?:saat|watch)\b/], ["Smart qolbaqlar", /\b(?:qolbaq|band)\b/]]),
    brand(35), model(13, watchModel), { id: "el_watchsize", label: "Korpus ölçüsü", native: 65, read: watchSize,
      readNative: value => watchSize({ title: /^\d+$/.test(value) ? `${value} mm` : value, description: "" }) },
    condition, declared("el_color", "Korpus rəngi", 64),
  ],
  [TABLET_CATEGORY]: [
    productType(66, [["Planşetlər", /\b(?:planset|ipad|tablet)\b/], ["Elektron kitablar", /\b(?:kindle|elektron kitab)\b/]]),
    brand(35), model(67, tabletModel), storage("mobile", 52), { ...ram, advanced: false },
    { id: "el_connection", label: "Şəbəkə", read: evidence => {
      const labels = tabletConnection(evidence);
      const sim = clean(String(evidence.item.formFieldValues?.[SIM_CARD_FIELD] ?? ""));
      if (noSim.test(sim)) return labels.filter(label => label !== "Mobil şəbəkə");
      if (/^(?:[12]|beli|var|(?:[12]|nano|mini|micro|e)?[- ]?sim)$/.test(sim) && !labels.includes("Mobil şəbəkə")) labels.push("Mobil şəbəkə");
      return labels;
    } },
    condition, declared("el_color", "Rəng", 68), simCard,
  ],
  "67": [
    productType(48, [["Monitorlar və ekranlar", /\bmonitor\b/], ["Videokartlar", /\b(?:videokart|gpu)\b/], ["Prosessorlar (CPU)", /\b(?:prosessor|cpu)\b/]]),
    brand(), { ...screen, label: "Ekran ölçüsü", native: undefined },
    { id: "el_panel", label: "Ekran növü", read: monitorPanel, advanced: true },
    { id: "el_refresh", label: "Yenilənmə tezliyi", read: monitorRefresh, advanced: true },
    { ...resolution, native: undefined }, condition,
  ],
  "68": [
    productType(49, [["Klaviaturalar və kompüter siçanları", /\b(?:klaviatura|sican|mouse)\b/], ["Web kameralar", /\b(?:veb kamera|webcam)\b/], ["Kabellər və adapterlar", /\b(?:kabel|adapter)\b/]]),
    brand(), { id: "el_connection", label: "Qoşulma", read: accessoryConnection }, condition,
  ],
  "73": [
    productType(60, [["Routerlər", /\b(?:router|marsrutlayici)\b/], ["Modemlər", /\bmodem\b/], ["Serverlər", /\bserver\b/]]),
    brand(), { id: "el_wifi", label: "Wi-Fi standartı", read: wifiStandard }, condition,
  ],
  "74": [
    // A multifunction printer also advertises its scanner in the title.
    productType(61, [["Printerlər", /\bprinter\b/], ["Surət çıxardan və skanerlər", /^(?!.*\bprinter\b).*\bskaner\b/]]),
    brand(), { id: "el_printtype", label: "Çap texnologiyası", read: printerType },
    { id: "el_duplex", label: "İkitərəfli çap", read: duplexPrinting }, condition,
  ],
  "77": [brand(), storage("computer"), { ...ram, advanced: false }, { id: "el_usage", label: "Təyinat", read: computerUsage }, cpu, gpu, condition],
  [MOBILE_NUMBERS_CATEGORY]: [{
    id: "el_operator", label: "Operator", native: MOBILE_OPERATOR_FIELD,
    read: ({ title }) => {
      const declared = title.split(" · ")[1];
      return listed(declared ?? title, ["Azercell", "Bakcell", "Nar", "Katel CDMA", "Digər"]);
    },
  }, condition],
  "30": [condition],
};

const deliveryFields = Object.fromEntries(Object.entries(electronicsFields).map(([id, fields]) => [id, [...fields, delivery]]));
// Old catalogue branches have no model-specific form contract. Reuse the
// text readers without assuming that a native field belongs to these ads.
const legacyPhones = [brand(), storage("mobile"), ram, condition];
const legacyComputers = [brand(), storage("computer"), ram, { ...cpu, read: laptopProcessor, display: laptopProcessorLabel }, { ...gpu, read: laptopGraphics }, condition];
const relatedDeviceFields: Readonly<Record<string, readonly Field[]>> = {
  "5": legacyPhones, "33": legacyPhones, "7": legacyComputers, "35": legacyComputers,
};

export function getElectronicsFilterFields(categoryId?: string): readonly Field[] {
  if (!categoryId) return [];
  if (categoryId === ELECTRONICS_ROOT_CATEGORY) return [delivery];
  return deliveryFields[categoryId] ?? relatedDeviceFields[categoryId] ?? [];
}

type DeviceChoice = { value: string; label: string; brandValues?: string[]; modelValues?: string[]; combinations?: Record<string, string[]>[] };
export type ElectronicsFilterOptions = Record<string, DeviceChoice[]>;

// Prefer the published form values. The explicit text rules support older ads without saved form fields.
function labelsFor(field: Field, evidence: Evidence, catalog: readonly ListingFieldOption[]) {
  if (field === delivery && evidence.item.adType && evidence.item.adType !== AD_TYPES.OFFER) return [];
  const stored = field.native && evidence.item.formFieldValues?.[field.native]?.toString().trim();
  if (!stored) return field.read(evidence);
  const options = catalog.find(input => input.id === field.native)?.options ?? [];
  const label = options.find(option => option.index === stored || clean(option.value) === clean(stored))?.value ?? stored;
  if (field.readNative) {
    if (options.length && /^\d+$/.test(label) && !options.some(option => option.value === label)) return [];
    return field.readNative(label, evidence);
  }
  return /^[0-9]+$/.test(label) ? [] : [label];
}

export function electronicsInventory(filters: SearchFilters, catalog: readonly ListingFieldOption[]) {
  const fields = getElectronicsFilterFields(filters.categoryId);
  const selected = fields.filter(field => filters.attrs?.[field.id]?.length);
  const isPhone = filters.categoryId === PHONE_CATEGORY;
  const storageField = isPhone ? PHONE_STORAGE_FIELD : filters.categoryId === TABLET_CATEGORY ? 52 : undefined;

  function inspect(item: Device) {
    const evidence: Evidence = { item, title: clean(item.title), description: clean(item.description ?? "") };
    const phoneBrands = isPhone ? labelsFor(phoneBrand, evidence, catalog) : undefined;
    if (phoneBrands?.length === 1) evidence.phoneBrand = phoneBrands[0];
    const otherTvType = filters.categoryId === TV_CATEGORY && !labelsFor(tvType, evidence, catalog).some(label => slug(label) === "televizorlar");
    const rawStorage = storageField ? item.formFieldValues?.[storageField]?.toString().trim() : undefined;
    const options = rawStorage ? catalog.find(field => field.id === storageField)?.options : undefined;
    const storage = options?.find(option => option.index === rawStorage)?.value ?? rawStorage;
    // A tablet may store both values in the single capacity field (e.g. 8/128 GB).
    const memory = isPhone || /[+/]/.test(storage ?? "") ? phoneMemory(evidence.title, evidence.description, clean(storage ?? "")) : undefined;
    const values = new Map(fields.map(field => {
      if (phoneBrands && field === phoneBrand) return [field.id, phoneBrands];
      if (memory && field.id === "el_storage") return [field.id, found(memory.storage)];
      if (memory && field.id === "el_ram") return [field.id, found(memory.ram)];
      return [field.id, televisionFields.has(field.id) && otherTvType ? [] : labelsFor(field, evidence, catalog)];
    }));
    if (isPhone && memory && !memory.hasRamEvidence && item.adType === "offer") {
      values.set("el_ram", found(publishedPhoneRam(values.get("el_brand")?.[0], values.get("el_model")?.[0], memory.storage)));
    }
    return values;
  }

  function matches(item: Device) {
    if (!selected.length) return true;
    const values = inspect(item);
    return selected.every(field => values.get(field.id)?.some(label => filters.attrs?.[field.id]?.includes(slug(label))));
  }

  function options(items: readonly Device[]): ElectronicsFilterOptions {
    const byField = new Map(fields.map(field => [
      field.id,
      new Map<string, DeviceChoice>(
        field.choices?.map(label => [slug(label), { value: slug(label), label }]),
      ),
    ]));
    if (filters.categoryId === MOBILE_NUMBERS_CATEGORY) {
      const operators = catalog.find(input => input.id === MOBILE_OPERATOR_FIELD)?.options ?? [];
      for (const { value: label, disabled } of operators) {
        if (!disabled) byField.get("el_operator")?.set(slug(label), { value: slug(label), label });
      }
    }
    for (const item of items) {
      const values = inspect(item);
      for (const field of fields) {
        const choices = byField.get(field.id)!;
        for (const label of values.get(field.id) ?? []) {
          const value = slug(label);
          if (!value) continue;
          const previous = choices.get(value);
          const memory = isPhone && (field.id === "el_storage" || field.id === "el_ram");
          const modelValues = memory ? [...new Set([...(previous?.modelValues ?? []), ...(values.get("el_model") ?? []).map(slug)])] : undefined;
          const brandValues = field.id === "el_model" || memory ? [...new Set([...(previous?.brandValues ?? []), ...(values.get("el_brand") ?? []).map(slug)])] : undefined;
          const combinations = memory ? previous?.combinations ?? [] : undefined;
          if (combinations) {
            combinations.push(Object.fromEntries(["el_brand", "el_model", "el_storage", "el_ram"]
              .filter(id => id !== field.id)
              .map(id => ["a" + id, (values.get(id) ?? []).map(slug)])));
          }
          choices.set(value, { value, label: field.display?.(label) ?? label, brandValues, modelValues, combinations });
        }
      }
    }
    return Object.fromEntries([...byField].map(([key, values]) => [key, [...values.values()].sort((a, b) =>
      a.label.localeCompare(b.label, "az", { numeric: true }))]));
  }

  return { matches, options, hasSelected: selected.length > 0 };
}

export function withoutElectronicsFilters(filters: SearchFilters): SearchFilters {
  return { ...filters, attrs: Object.fromEntries(Object.entries(filters.attrs ?? {}).filter(([key]) => !key.startsWith("el_"))) };
}
