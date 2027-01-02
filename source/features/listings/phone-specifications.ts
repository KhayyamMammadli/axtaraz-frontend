import { normalizeCatalogText } from "@/features/search/catalog-option-matching";
import suggestions from "./phone-models.json";
import type { ListingFieldOption } from "./edit-api";

// Factory specifications only. Leave regional, storage and condition-dependent facts to the seller.
// Screen sizes in inches, main rear camera in MP, maximum screen refresh rate in Hz.
type Specs = {
  diagonal: number;
  panel?: "OLED" | "AMOLED" | "LCD";
  camera?: number;
  frequency?: number;
  pixels?: string;
  network?: "4G / LTE" | "5G";
  os?: "iOS" | "Android";
  port?: "Lightning" | "USB-C";
};

function iphone(diagonal: number, pixels: string, camera: number, frequency: number, port: Specs["port"],
  network: Specs["network"] = "5G", panel: Specs["panel"] = "OLED"): Specs {
  return { diagonal, pixels, camera, frequency, port, network, panel, os: "iOS" };
}

function galaxy(diagonal: number, camera: number, frequency = 120, has5G = true): Specs {
  return { diagonal, camera, frequency, panel: "AMOLED", os: "Android", port: "USB-C", network: has5G ? "5G" : undefined };
}

// Manufacturer model comparisons and technical specifications. Match complete names, never substrings.
// https://www.apple.com/iphone/compare/ · https://support.apple.com/en-euro/111870
const models: Record<string, Record<string, Specs>> = {
  apple: {
    "iPhone 17 Pro Max": iphone(6.9, "2868 × 1320", 48, 120, "USB-C"),
    "iPhone 17 Pro": iphone(6.3, "2622 × 1206", 48, 120, "USB-C"),
    "iPhone 17": iphone(6.3, "2622 × 1206", 48, 120, "USB-C"),
    "iPhone Air": iphone(6.5, "2736 × 1260", 48, 120, "USB-C"),
    "iPhone 16 Pro Max": iphone(6.9, "2868 × 1320", 48, 120, "USB-C"),
    "iPhone 16 Pro": iphone(6.3, "2622 × 1206", 48, 120, "USB-C"),
    "iPhone 16 Plus": iphone(6.7, "2796 × 1290", 48, 60, "USB-C"),
    "iPhone 16": iphone(6.1, "2556 × 1179", 48, 60, "USB-C"),
    "iPhone 16e": iphone(6.1, "2532 × 1170", 48, 60, "USB-C"),
    "iPhone 15 Pro Max": iphone(6.7, "2796 × 1290", 48, 120, "USB-C"),
    "iPhone 15 Pro": iphone(6.1, "2556 × 1179", 48, 120, "USB-C"),
    "iPhone 15 Plus": iphone(6.7, "2796 × 1290", 48, 60, "USB-C"),
    "iPhone 15": iphone(6.1, "2556 × 1179", 48, 60, "USB-C"),
    "iPhone 14 Pro Max": iphone(6.7, "2796 × 1290", 48, 120, "Lightning"),
    "iPhone 14 Pro": iphone(6.1, "2556 × 1179", 48, 120, "Lightning"),
    "iPhone 14 Plus": iphone(6.7, "2778 × 1284", 12, 60, "Lightning"),
    "iPhone 14": iphone(6.1, "2532 × 1170", 12, 60, "Lightning"),
    "iPhone 13 Pro Max": iphone(6.7, "2778 × 1284", 12, 120, "Lightning"),
    "iPhone 13 Pro": iphone(6.1, "2532 × 1170", 12, 120, "Lightning"),
    "iPhone 13": iphone(6.1, "2532 × 1170", 12, 60, "Lightning"),
    "iPhone 13 Mini": iphone(5.4, "2340 × 1080", 12, 60, "Lightning"),
    "iPhone 12 Pro Max": iphone(6.7, "2778 × 1284", 12, 60, "Lightning"),
    "iPhone 12 Pro": iphone(6.1, "2532 × 1170", 12, 60, "Lightning"),
    "iPhone 12": iphone(6.1, "2532 × 1170", 12, 60, "Lightning"),
    "iPhone 12 Mini": iphone(5.4, "2340 × 1080", 12, 60, "Lightning"),
    "iPhone 11 Pro Max": iphone(6.5, "2688 × 1242", 12, 60, "Lightning", "4G / LTE"),
    "iPhone 11 Pro": iphone(5.8, "2436 × 1125", 12, 60, "Lightning", "4G / LTE"),
    "iPhone 11": iphone(6.1, "1792 × 828", 12, 60, "Lightning", "4G / LTE", "LCD"),
    "iPhone SE 2022": iphone(4.7, "1334 × 750", 12, 60, "Lightning", "5G", "LCD"),
    "iPhone SE 2020": iphone(4.7, "1334 × 750", 12, 60, "Lightning", "4G / LTE", "LCD"),
    "iPhone XS Max": iphone(6.5, "2688 × 1242", 12, 60, "Lightning", "4G / LTE"),
    "iPhone XS": iphone(5.8, "2436 × 1125", 12, 60, "Lightning", "4G / LTE"),
    "iPhone XR": iphone(6.1, "1792 × 828", 12, 60, "Lightning", "4G / LTE", "LCD"),
    "iPhone X": iphone(5.8, "2436 × 1125", 12, 60, "Lightning", "4G / LTE"),
    "iPhone 8 Plus": iphone(5.5, "1920 × 1080", 12, 60, "Lightning", "4G / LTE", "LCD"),
    "iPhone 8": iphone(4.7, "1334 × 750", 12, 60, "Lightning", "4G / LTE", "LCD"),
  },
  // https://www.samsung.com/uk/smartphones/compare/
  samsung: {
    "Galaxy S25 Ultra": galaxy(6.9, 200), "Galaxy S25+": galaxy(6.7, 50), "Galaxy S25": galaxy(6.2, 50),
    "Galaxy S24 Ultra": galaxy(6.8, 200), "Galaxy S24+": galaxy(6.7, 50), "Galaxy S24": galaxy(6.2, 50),
    "Galaxy S23 Ultra": galaxy(6.8, 200), "Galaxy S23": galaxy(6.1, 50), "Galaxy S22": galaxy(6.1, 50),
    "Galaxy A56": galaxy(6.7, 50), "Galaxy A55": galaxy(6.6, 50), "Galaxy A54": galaxy(6.4, 50),
    "Galaxy A36": galaxy(6.7, 50), "Galaxy A35": galaxy(6.6, 50), "Galaxy A34": galaxy(6.6, 48),
    "Galaxy A16": galaxy(6.7, 50, 90, false), "Galaxy A15": galaxy(6.5, 50, 90, false),
    "Galaxy Z Flip6": galaxy(6.7, 50), "Galaxy Z Fold6": galaxy(7.6, 50),
  },
  // https://www.mi.com/global/product/ · omit differences between 4G/5G and regional versions.
  xiaomi: {
    "15": { diagonal: 6.36, panel: "AMOLED", frequency: 120, camera: 50, network: "5G" },
    "14": { diagonal: 6.36, panel: "AMOLED", frequency: 120, camera: 50, network: "5G" },
    "13": { diagonal: 6.36, panel: "AMOLED", frequency: 120, camera: 50, network: "5G" },
    "Redmi Note 14 Pro": { diagonal: 6.67, panel: "AMOLED", frequency: 120 },
    "Redmi Note 14": { diagonal: 6.67, panel: "AMOLED", frequency: 120 },
    "Redmi Note 13 Pro": { diagonal: 6.67, panel: "AMOLED", frequency: 120, camera: 200 },
    "Redmi Note 13": { diagonal: 6.67, panel: "AMOLED", frequency: 120 },
    "Redmi Note 12": { diagonal: 6.67, panel: "AMOLED", frequency: 120 },
    "Redmi 13C": { diagonal: 6.74, frequency: 90, camera: 50 },
    "Redmi 12": { diagonal: 6.79, frequency: 90, camera: 50 },
  },
  // https://www.honor.com/global/phones/
  honor: {
    "Magic7 Pro": { diagonal: 6.8, panel: "OLED", frequency: 120 },
    "Magic6 Pro": { diagonal: 6.8, panel: "OLED", frequency: 120 },
    "200": { diagonal: 6.7, panel: "AMOLED", frequency: 120 },
    "90": { diagonal: 6.7, panel: "AMOLED", frequency: 120 },
    "X9c": { diagonal: 6.78, panel: "AMOLED", frequency: 120 },
    "X9b": { diagonal: 6.78, panel: "AMOLED", frequency: 120 },
    "X8b": { diagonal: 6.7, panel: "AMOLED", frequency: 90 },
    "X7c": { diagonal: 6.77, frequency: 120 },
  },
  // https://consumer.huawei.com/en/phones/
  huawei: {
    "Pura 70": { diagonal: 6.58, panel: "OLED", frequency: 120 },
    "P60 Pro": { diagonal: 6.67, panel: "OLED", frequency: 120 },
    "P50 Pro": { diagonal: 6.6, panel: "OLED", frequency: 120 },
    "P40": { diagonal: 6.1, panel: "OLED" },
    "P30": { diagonal: 6.1, panel: "OLED" },
    "Mate 50 Pro": { diagonal: 6.74, panel: "OLED", frequency: 120 },
    "nova 12": { diagonal: 6.7, panel: "OLED", frequency: 120 },
    "nova 11": { diagonal: 6.7, panel: "OLED", frequency: 120 },
  },
};

function byBrand(brand: string) {
  const name = normalizeCatalogText(brand);
  const key = name === "apple iphone" || name === "iphone" ? "apple" : name;
  return Object.hasOwn(models, key) ? models[key] : undefined;
}

// Only these models have checked factory specifications.
export function phoneModels(brand: string) {
  const names = Object.keys(byBrand(brand) ?? {});
  // JS enumerates integer keys first, in ascending order. Show newer numeric models first.
  const numeric = names.filter(name => /^\d+$/.test(name));
  return [...numeric.reverse(), ...names.slice(numeric.length)];
}

// The name catalogue is wider than the verified specifications. Selecting
// a name on its own must never guess a camera, network or screen value.
const phoneKey = (name: string) => normalizeCatalogText(name).replace(/plus$/, "+").replace(/[^a-z0-9+]/g, "");
const additional = new Map(Object.entries(suggestions).map(([brand, list]) => [normalizeCatalogText(brand), list]));
const nameCatalogues = new Map<string, { labels: string[]; lookup: Map<string, string> }>();

function phoneNames(brand: string) {
  const text = normalizeCatalogText(brand);
  const key = text === "apple" || text === "iphone" ? "apple iphone" : text;
  const existing = nameCatalogues.get(key);
  if (existing) return existing;
  const extra = additional.get(key);
  if (!extra) return;
  const lookup = new Map<string, string>();
  for (const label of [...phoneModels(brand), ...extra]) {
    const id = phoneKey(label);
    if (!lookup.has(id)) lookup.set(id, label);
  }
  const catalog = { labels: [...lookup.values()], lookup };
  nameCatalogues.set(key, catalog);
  return catalog;
}

export function suggestedPhones(brand: string) {
  return phoneNames(brand)?.labels ?? [];
}

const attributes = [
  ["diagonal", 267, "Ekran diaqonalı, düym", "diagonal"],
  ["camera_mp", 268, "Kamera, MP", "camera"],
  ["display_panel", 270, "Ekran texnologiyası", "panel"],
  ["frequency", 272, "Yenilənmə tezliyi, Hz", "frequency"],
  ["os", 160, "Əməliyyat sistemi", "os"],
  ["mobile_network", 161, "Mobil şəbəkə", "network"],
  ["connector", 269, "Port", "port"],
  ["definition", 271, "Qətnamə", "pixels"],
] as const;

type Answers = Record<number, string>;

function answer(field: ListingFieldOption, values: Answers) {
  const raw = values[field.id] ?? "";
  return field.options.find(o => !o.disabled && (o.index === raw || o.value === raw))?.value ??
    (field.options.length ? "" : raw);
}

// One complete name per variant. A "+" and "Plus" describe the same suffix.
const modelKey = (name: string) => normalizeCatalogText(name).replace(/ plus$/, "+");
const names = new Map(Object.values(models).map(group => [
  group, new Map(Object.keys(group).map(name => [modelKey(name), name])),
]));

export function cataloguePhoneModel(brand: string, title: string) {
  const catalogue = phoneNames(brand);
  if (!catalogue) return;
  const prefix = normalizeCatalogText(brand) + " ";
  const text = normalizeCatalogText(title).replace(/\s+(?:\d{1,2}\s*\/\s*)?\d{1,4}\s*(?:gb|tb)$/, "");
  const name = text.startsWith(prefix) ? text.slice(prefix.length) : text;
  return catalogue.lookup.get(phoneKey(name));
}

function phoneSpecifications(brand: string, model: string) {
  const catalogue = byBrand(brand);
  if (!catalogue) return;
  const key = names.get(catalogue)?.get(modelKey(model));
  return key ? catalogue[key] : undefined;
}

export function phoneFilterDefaults(brand: string, model: string) {
  const specs = phoneSpecifications(brand, model);
  const defaults: Record<string, string> = {};
  if (!specs) return defaults;
  for (const [code, , , property] of attributes) {
    const value = specs[property];
    if (value === undefined || (property === "pixels" && value !== "1920 × 1080")) continue;
    defaults[code] = property === "pixels" ? "Full HD" : String(value);
  }
  return defaults;
}

// Derive defaults instead of copying them into the seller's draft. A cleared field is
// an explicit override too. Switching model or brand discards all old derived values.
export function phoneDefaults(category: string, fields: ListingFieldOption[], entered: Answers) {
  if (category !== "65") return;
  const brand = fields.find(f => f.id === 41 && f.title === "Marka");
  const model = fields.find(f => f.id === 13 && f.title === "Model");
  if (!brand || !model) return;
  const specs = phoneSpecifications(answer(brand, entered), answer(model, entered));
  if (!specs) return;
  const defaults: Answers = {};
  for (const [code, id, title, property] of attributes) {
    const value = specs[property];
    if (value === undefined) continue;
    const field = fields.find(f => f.code ? f.code.split("__")[0] === "attr_" + code : f.id === id && f.title === title);
    if (!field || Object.hasOwn(entered, field.id)) continue;
    if (field.options.length) {
      // Use only enabled values published by the form. Never round a pixel count to a generic HD tier.
      const label = value === "1920 × 1080" ? "Full HD" : String(value);
      const choice = field.options.find(o => !o.disabled && o.value === label);
      if (choice) defaults[field.id] = choice.index;
    } else if (field.type === "field" && typeof value === "number" &&
      value >= (field.min ?? 0) && value <= (field.max ?? Infinity)) {
      defaults[field.id] = String(value);
    }
  }
  return { defaults, pixels: specs.pixels, count: Object.keys(defaults).length };
}
