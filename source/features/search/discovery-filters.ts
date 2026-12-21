import { normalizeFilterNumber } from "./filter-number";
import { marketDelivery, deliveryAvailable } from "./market-delivery";
import { marketSpecialties } from "./market-specialties";
import { marketJobs } from "./market-jobs";
import { marketGoods } from "./market-goods";
import { PHONE_CATEGORY, SIM_CARD_FIELD, TABLET_CATEGORY, noSim } from "./phone-specs";
import { marketTech } from "./market-tech";
import { marketProperty } from "./market-property";
import { extraTopics } from "./extra-topics";
import { discoveryDetails } from "./discovery-details";
import { topics } from "./discovery-topics";
import { propertyExtras } from "./property-extras";
import { technicalFields } from "./technical-fields";
import type { SearchFilters } from "./api";
import type { Listing } from "@/features/listings/data";
import { normalizeCatalogText } from "./catalog-option-matching";

export type DiscoveryField = {
  categories: number[];
  id: string;
  label: string;
  choices?: Record<string, [string, RegExp]>;
  measure?: RegExp;
  unit?: string;
  integer?: boolean;
  primary?: boolean;
};

const topicFields: DiscoveryField[] = [...new Set(topics.map(topic => topic[1]))].map(category => ({
  id: "topic", label: "Mövzu", categories: category === 2 ? [2, 30] : [category], primary: true,
  choices: Object.fromEntries(topics.filter(topic => topic[1] === category)
    .map(([, , key, label, pattern]) => [key, [label, pattern]])),
}));

// Crop shared specifications once, before rendering or validating URL
// values. A phone display and a camera recording have different resolutions.
const deviceChoices: Record<number, Record<string, string[]>> = {
  65: {
    connector: ["usb-c", "micro", "lightning", "jack"],
    display_panel: ["amoled", "oled", "ips", "lcd"],
    definition: ["hd", "fhd", "qhd"],
  },
  67: { connector: ["usb-c", "usb-a", "hdmi", "dp", "jack"] },
  69: { connector: ["usb-c", "usb-a", "hdmi", "dp", "jack"], definition: ["hd", "fhd", "qhd", "uhd"] },
  75: { wireless: ["bluetooth", "wifi"] },
  76: { features: ["nfc", "wireless", "esim"], wireless: ["bluetooth", "wifi"], display_panel: ["amoled", "oled", "ips", "lcd"] },
  78: { connector: ["usb-c", "micro", "lightning", "jack"], definition: ["hd", "fhd", "qhd", "uhd"] },
};

const byCategory = new Map<number, DiscoveryField[]>();
for (const field of [...topicFields, ...propertyExtras, ...technicalFields, ...extraTopics, ...discoveryDetails, ...marketProperty, ...marketTech, ...marketGoods, ...marketJobs, ...marketSpecialties, ...marketDelivery]) {
  for (const category of field.categories) {
    const list = byCategory.get(category) ?? [];
    const allowed = deviceChoices[category]?.[field.id];
    const choices = field.choices;
    if (allowed && choices) {
      list.push({ ...field, choices: Object.fromEntries(allowed.map(id => [id, choices[id]])) });
    } else {
      list.push(field);
    }
    byCategory.set(category, list);
  }
}

export function discoveryFields(category?: string) {
  return byCategory.get(Number(category ?? 0)) ?? [];
}

const local = (key: string) => key.startsWith("dx_");

export function hasDiscoveryFilters(filters: SearchFilters) {
  return Object.keys(filters.attrs ?? {}).some(local) || Object.keys(filters.ranges ?? {}).some(local);
}

export function withoutDiscoveryFilters(filters: SearchFilters): SearchFilters {
  if (!hasDiscoveryFilters(filters)) return filters;
  return {
    ...filters,
    attrs: Object.fromEntries(Object.entries(filters.attrs ?? {}).filter(([id]) => !local(id))),
    ranges: Object.fromEntries(Object.entries(filters.ranges ?? {}).filter(([id]) => !local(id))),
  };
}

export function matchesDiscovery(item: Pick<Listing, "title" | "description" | "adType" | "priceAmount" | "salaryPeriod" | "formFieldValues">, filters: SearchFilters) {
  if (!hasDiscoveryFilters(filters)) return true;
  const text = normalizeCatalogText(`${item.title}. ${item.description ?? ""}`);
  // The editor appends ordinary, user-visible "Label: value" lines to legacy descriptions.
  // Match only known labels and options. Prefer existing native answers when available.
  const lines = item.description?.includes(":") ? item.description.split(/\r?\n/).map(line => line.trim()) : [];
  const sim = filters.categoryId === PHONE_CATEGORY || filters.categoryId === TABLET_CATEGORY
    ? normalizeCatalogText(String(item.formFieldValues?.[SIM_CARD_FIELD] ?? "")) : "";
  return discoveryFields(filters.categoryId).every(field => {
    const key = `dx_${field.id}`;
    const selected = filters.attrs?.[key];
    const range = filters.ranges?.[key];
    if (!selected?.length && !range) return true;
    const prefix = field.label + ": ";
    const declared = lines.find(line => line.startsWith(prefix))?.slice(prefix.length);
    const choice = declared && field.choices && Object.keys(field.choices).find(id => field.choices![id][0] === declared);
    if ((key === "dx_delivery_fee" || key === "dx_delivery_method") && selected?.length) {
      if (item.adType && item.adType !== "offer") return false;
      return selected.some(value => (choice ? choice === value : field.choices?.[value]?.[1].test(text)) && (value === "pickup" || deliveryAvailable(item)));
    }
    if (key === "dx_appliance_type" && selected?.length && item.formFieldValues?.[105] != null) {
      const stored = String(item.formFieldValues[105]);
      if (field.choices && Object.hasOwn(field.choices, stored)) return selected.includes(stored);
    }
    if (key === "dx_salary_period" && selected?.length && item.salaryPeriod !== undefined) {
      return item.salaryPeriod !== null && selected.includes(item.salaryPeriod);
    }
    if (key === "dx_topic" && selected?.includes("free") && (item.adType !== "offer" || Number(item.priceAmount) > 0)) return false;
    if (selected?.length) return selected.some(value => {
      const pattern = field.choices?.[value]?.[1];
      if (!pattern) return false;
      if (sim && (key === "dx_sim_format" || (key === "dx_features" && value === "esim"))) {
        if (noSim.test(sim)) return false;
        if (key === "dx_sim_format" && /\b(?:mini|micro|nano)[- ]?sim\b/.test(sim)) return pattern.test(sim);
        if (key === "dx_features" && /\be[- ]?sim\b/.test(sim)) return pattern.test(sim);
      }
      return choice ? choice === value : pattern.test(text);
    });
    if (!range || !field.measure) return true;
    const suffix = field.unit ? " " + field.unit : "";
    const number = declared?.endsWith(suffix) ? declared.slice(0, declared.length - suffix.length) : undefined;
    const exact = normalizeFilterNumber(number, field.integer ? "integer" : "decimal");
    if (exact !== undefined) return Number(exact) >= Number(range.min ?? 0) && Number(exact) <= Number(range.max ?? Infinity);
    const raw = text.match(field.measure)?.[1];
    if (raw === undefined) return false;
    // Only integer patterns that explicitly capture grouped thousands accept a separator.
    const value = Number(field.integer && /^\d{1,3}[ .]\d{3}$/.test(raw) ? raw.replace(/[ .]/, "") : raw.replace(",", "."));
    return value >= Number(range.min ?? 0) && value <= Number(range.max ?? Infinity);
  });
}
