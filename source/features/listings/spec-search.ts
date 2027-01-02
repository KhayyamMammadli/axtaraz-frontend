import { AUDIO_PRODUCT_TYPES, AUDIO_VIDEO_CATEGORY } from "@/features/search/audio-product-types";
import { normalizeCatalogText } from "@/features/search/catalog-option-matching";
import { AGE_FIELD, catalogFieldKey, DATING_CATEGORY, LOST_ITEMS } from "@/features/search/catalog-scope";
import { discoveryFields } from "@/features/search/discovery-filters";
import { electronicsInventory, getElectronicsFilterFields } from "@/features/search/electronics-filters";
import { parseFilters } from "@/features/search/filter-url";
import { lostItemFields } from "@/features/search/lost-item-filters";
import { FOREIGN_PROPERTY_CATEGORY, getPropertyFilterFields } from "@/features/search/property-filter-fields";
import { isPropertyRange } from "@/features/search/property-filter-values";
import { getServiceFilterFields } from "@/features/search/service-filters";
import { getTransportFilterFields } from "@/features/search/transport-filter-fields";
import { transportFilterOptions } from "@/features/search/transport-filter-values";
import type { Listing } from "./data";
import type { ProductSpec } from "./product-detail-specs";

type Selection = Record<string, string>;
const norm = (text: string) => normalizeCatalogText(text).replace(/[^a-z0-9]+/g, " ").trim();
function option(labels: Readonly<Record<string, string>> | undefined, text: string) {
  if (labels && Object.hasOwn(labels, text)) return text;
  const key = norm(text);
  if (key) return Object.entries(labels ?? {}).find(([, label]) => norm(label) === key)?.[0];
}

function exactRange(value: string) {
  return /^(\d+(?:[.,]\d+)?)\s*(?:m²|m2|km|sot|ha|il|otaq(?:lı)?)?$/i.exec(value.trim())?.[1]?.replace(",", ".");
}

// Only link supported public filters. Never forward arbitrary spec text or private form data.
function destination(category: string, selection: Selection) {
  const params = { category, ...selection };
  const parsed = parseFilters(params);
  for (const [key, value] of Object.entries(selection)) {
    if (key === "audio_type") {
      if (parsed.audioType !== value) return;
    } else if (key.startsWith("a") && !parsed.attrs?.[key.slice(1)]?.includes(value)) return;
    else if (key.startsWith("r") && !parsed.ranges?.[key.slice(1)]) return;
  }
  return "/full-search?" + new URLSearchParams(params);
}

function binary(spec: ProductSpec) {
  if (spec.label === "Vəziyyət" || spec.label === "Vəziyyəti") {
    if (spec.value === "Yeni") return "1";
    if (/^(İşlənmiş|Sürülmüş)$/.test(spec.value)) return "0";
  }
  if (spec.label === "Çatdırılma" && /^(Var|Yoxdur)$/.test(spec.value)) return spec.value === "Var" ? "1" : "0";
  if (spec.fieldId === 144 && /^(Bəli|Xeyr)$/.test(spec.value)) return spec.value === "Bəli" ? "1" : "0";
}

/** Resolve on the server, using the same option values and dependencies as the search drawer. */
export function specSearchLinks(item: Listing): Record<string, string> {
  const category = item.categoryId ?? String(item.breadcrumb?.at(-1)?.id ?? "");
  const links: Record<string, string> = {};
  if (!/^[1-9]\d*$/.test(category)) return links;
  function link(label: string, selection: Selection) {
    if (Object.hasOwn(links, label)) return;
    const href = destination(category, selection);
    if (href) links[label] = href;
  }
  link("Kateqoriya", {});
  if (category !== FOREIGN_PROPERTY_CATEGORY) {
    if (item.location) link("Şəhər", { location: item.location });
    if (item.subway) link("Metro", { metro: item.subway, ...(item.location ? { location: item.location } : {}) });
  }

  const specs = item.specs ?? [];
  const find = (label: string, native?: number) => specs.find(s => native && s.fieldId === native)
    ?? specs.find(s => norm(s.label) === norm(label) || (label === "Vəziyyəti" && s.label === "Vəziyyət"));
  const electronics = getElectronicsFilterFields(category);
  if (electronics.length) {
    // The detail endpoint already resolved the seller's option IDs to public labels.
    const answers: Record<number, string> = {};
    for (const field of electronics) {
      const spec = find(field.label, field.native);
      if (spec && field.native) answers[field.native] = binary(spec) ?? spec.value;
    }
    const options = electronicsInventory({ categoryId: category }, []).options([{ ...item, formFieldValues: answers }]);
    const model: Selection = {};
    for (const field of electronics) {
      const spec = find(field.label, field.native);
      if (!spec) continue;
      const choices = options[field.id] ?? [];
      const expected = field.id === "el_delivery" ? (binary(spec) === "1" ? "Var" : "Yoxdur") : spec.value;
      const value = choices.find(c => norm(c.label) === norm(expected))?.value
        ?? (choices.length === 1 && !field.choices ? choices[0].value : undefined);
      if (!value) continue;
      const key = "a" + field.id;
      const withModel = ["el_model", "el_color", "el_storage", "el_ram"].includes(field.id);
      link(spec.label, { ...(withModel && model.ael_brand ? model : {}), [key]: value });
      if (field.id === "el_brand" || field.id === "el_model") model[key] = value;
    }
  }

  const vehicles = getTransportFilterFields(category);
  const property = getPropertyFilterFields(category);
  const model: Selection = {};
  const numeric: Record<number, string> = {};
  for (const field of vehicles) {
    const spec = find(field.label, typeof field.id === "number" ? field.id : undefined);
    if (spec && typeof field.id === "number") numeric[field.id] = binary(spec) ?? spec.optionIndex ?? spec.value;
  }
  const observed = vehicles.length ? transportFilterOptions(category, [{ ...item, formFieldValues: numeric }]) : {};
  for (const field of [...vehicles, ...property]) {
    const spec = find(field.label, typeof field.id === "number" ? field.id : undefined);
    if (!spec) continue;
    const selection: Selection = {};
    if (field.requires) selection["a" + field.requires.id] = field.requires.value;
    if (field.kind === "model" || field.kind === "year" || field.kind === "color") Object.assign(selection, model);
    if ("range" in field && field.range || property.some(f => f === field && isPropertyRange(f))) {
      const amount = exactRange(spec.value);
      if (amount) link(spec.label, { ...selection, ["r" + field.id]: amount + "~" + amount });
      continue;
    }
    const key = "a" + field.id;
    const choices = vehicles.find(v => v.id === field.id);
    const actual = choices ? observed[choices.id]?.find(c => c.count > 0) : undefined;
    const value = option(field.options, spec.value) ?? actual?.value ?? binary(spec) ?? spec.optionIndex;
    if (!value) continue;
    link(spec.label, { ...selection, [key]: value });
    if (field.kind === "make" || field.kind === "model") model[key] = value;
  }
  for (const field of getServiceFilterFields(category)) {
    const spec = find(field.label, field.native);
    if (!spec) continue;
    const value = field.choices.find(([, label]) => norm(label) === norm(spec.value))?.[0] ?? binary(spec) ?? spec.optionIndex;
    if (value) link(spec.label, { ["a" + field.id]: value });
  }
  for (const field of discoveryFields(category)) {
    const spec = find(field.label);
    if (!spec) continue;
    const choice = Object.entries(field.choices ?? {}).find(([, [label]]) => norm(label) === norm(spec.value));
    if (choice) link(spec.label, { ["adx_" + field.id]: choice[0] });
    const n = field.measure && exactRange(spec.value);
    if (n) link(spec.label, { ["rdx_" + field.id]: n + "~" + n });
  }
  if (category === LOST_ITEMS) for (const field of lostItemFields) {
    const spec = find(field.label);
    const value = spec && option(field.options, spec.value);
    if (spec && value) link(spec.label, { ["a" + field.id]: value });
  }
  for (const spec of specs) {
    if (category === AUDIO_VIDEO_CATEGORY && spec.label === "Məhsul növü") {
      const value = option(AUDIO_PRODUCT_TYPES, spec.value);
      if (value) link(spec.label, { audio_type: value });
    }
    const id = spec.fieldId ?? (spec.label === "Vəziyyət" ? 8 : spec.label === "Çatdırılma" ? 9 : undefined);
    if (!id) continue;
    if (category === DATING_CATEGORY && id === 125) {
      const age = exactRange(spec.value);
      if (age) link(spec.label, { ["r" + AGE_FIELD]: age + "~" + age });
      continue;
    }
    const key = catalogFieldKey(category, id);
    if (!key) continue;
    const value = key.startsWith("text_") ? spec.value.trim() : binary(spec) ?? spec.optionIndex;
    if (value && value.length <= 80 && !/@|https?:|\d{7}/i.test(value)) link(spec.label, { ["a" + key]: value });
  }
  return links;
}
