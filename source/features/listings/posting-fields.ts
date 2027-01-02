import { binaryValue } from "./editor-attributes";
import { electronicsLayout } from "./electronics-posting";
import { normalizeCatalogText } from "@/features/search/catalog-option-matching";
import { isServiceCategory } from "@/features/search/service-filters";
import { discoveryFields } from "@/features/search/discovery-filters";
import { electronicsFieldKey } from "@/features/search/electronics-attributes";
import { getElectronicsFilterFields } from "@/features/search/electronics-filters";
import { filterRequirement } from "@/features/search/filter-relevance";
import type { ListingFieldOption as Field } from "./edit-api";
import type { ListingEditorValues } from "./listing-editor-draft";
import { editorSelectedIndex } from "./listing-editor-fields";

// Only resolve a new choice. Editing an existing listing or recovering a draft
// must keep its original field IDs and category, even if the catalogue changes.
const shortcuts = new Map([["33", "65"], ["37", "117"], ["42", "56"], ["116", "48"]]);
export function postingDestination(id: string, options: readonly { value: string }[]) {
  const target = shortcuts.get(id);
  return target && options.some(item => item.value === target) ? target : id;
}

// Some deployed catalogues omit "code". Resolve only category-local labels
// from the search catalogue. The original server field and ID stay untouched.
export function attributeKey(field: Field, category: string) {
  const deviceKey = electronicsFieldKey(category, getElectronicsFilterFields(category), field);
  if (deviceKey) return deviceKey;
  if (field.code?.startsWith("attr_")) return field.code.slice(5).split("__")[0];
  if (category === "79") {
    if (field.title === "Əşya vəziyyəti") return "furnished";
    if (field.title === "Çıxarış") return "deed";
    if (field.title === "Sənəd növü") return "document_type";
  }
  return discoveryFields(category).find(item => item.label === field.title)?.id;
}

const transactions = new Map([["79",69], ["80",76], ["82",81], ["83",364]]);

// Only group controls supplied by the form. Some catalogues publish the
// handover and fee options independently, with no delivery switch.
function saleRole(field: Field) {
  if ((field.id === 8 && field.type === "checkbox") || field.code === "condition") return "condition";
  if ((field.id === 9 && field.type === "checkbox") || field.code === "attr_srv_delivery") return "delivery";
  if (field.id === 155 || field.code === "attr_delivery_method" || field.code === "delivery_method") return "method";
  if (field.id === 154 || field.code === "attr_delivery_fee" || field.code === "delivery_fee") return "fee";
}

export function splitSaleFields(fields: Field[]) {
  const product: Field[] = [];
  const groups: Record<"condition" | "delivery" | "method" | "fee", Field[]> = {
    condition: [], delivery: [], method: [], fee: [],
  };
  for (const field of fields) {
    const role = saleRole(field);
    if (role) groups[role].push(field);
    else product.push(field);
  }
  return { product, condition: groups.condition, delivery: groups.delivery, terms: [...groups.condition, ...groups.delivery], shipping: [...groups.method, ...groups.fee] };
}

// The current API stores one optional method. Only offer the matching
// confirmation when the catalogue supplies exactly these two methods.
export function handoverChoice(field: Field, delivery: string) {
  if (saleRole(field) !== "method" || field.required || !delivery || field.options.length !== 2 ||
      !["regions", "pickup"].every(key => field.options.some(o => o.index === key && !o.disabled))) return;
  return delivery === "1"
    ? { key: "regions", label: "Bölgələrə də çatdırıram" }
    : { key: "pickup", label: "Alıcı ünvandan götürə bilər" };
}

// A deliberate reset also clears saved details, even when "Yoxdur" hid them.
// Merely toggling delivery off and on keeps the current form answers.
export function saleChange(field: Field, value: string, fields: Field[]): Record<number, string> {
  const answers: Record<number, string> = { [field.id]: value };
  if (!value && saleRole(field) === "delivery") {
    for (const detail of splitSaleFields(fields).shipping) {
      if (!detail.required) answers[detail.id] = "";
    }
  }
  return answers;
}

// Use search's dependency rules for fields that have a corresponding search key.
// Unknown and required fields must remain reachable.
export function relevantFields(category: string, fields: Field[], values: Record<number, string>) {
  const answers = new Map<string, string>();
  const attributes = new Map(fields.map(field => [field, attributeKey(field, category)]));
  for (const field of fields) {
    const raw = values[field.id] ?? "";
    const answer = editorSelectedIndex(category, field, raw) || raw;
    answers.set("a" + field.id, answer);
    const key = attributes.get(field);
    if (key) {
      answers.set("a" + key, answer);
      answers.set("adx_" + key, answer);
    }
  }
  const { terms, shipping } = splitSaleFields(fields);
  const toggle = terms.find(field => saleRole(field) === "delivery");
  const delivery = toggle && binaryValue({ id: 9 }, values[toggle.id]);
  // Older ads can have delivery details without an explicit yes/no answer.
  const showShipping = !toggle || delivery === "1" || (!delivery && shipping.some(f => values[f.id]));
  const operation = transactions.get(category);
  const transaction = operation && answers.get("a" + operation);
  const rent = transaction && ["3724","3870","4163","rent"].includes(transaction);
  const keys = [...answers.keys()];
  return fields.filter(field => {
    const key = attributes.get(field);
    if (field.required) return true;
    if (shipping.includes(field)) return showShipping || !!handoverChoice(field, delivery ?? "");
    if (!key) return true;
    if (category === "30" && (key === "phone_accessory" || key === "phone_part") &&
      answers.get("adx_topic") === "" && !values[field.id]) return false;
    if (category === "78" && key === "el_sim" && answers.get("ael_connection") === "Wi-Fi") return false;
    if (rent && ["property_financing","property_terms"].includes(key)) return false;
    if (transaction && !rent && (key === "furnished" || (category === "79" && key === "topic"))) return false;
    const rule = filterRequirement(category, "adx_" + key, keys)
      ?? filterRequirement(category, "rdx_" + key, keys)
      ?? filterRequirement(category, "a" + key, keys);
    const parent = rule && answers.get(rule.key);
    return !rule || !parent || rule.values.includes(parent);
  });
}

const essentials = new Set(["Marka", "Model", "Əməliyyat", "Əmlakın növü", "Elan növü", "Sahə, m²",
  "Məhsul növü", "Məhsul kateqoriyası", "Texnika növü", "Xidmətin növü", "Kursun istiqaməti",
  "Əşya növü", "Hadisə", "Nə itib və ya tapılıb?", "Fəaliyyət sahəsi"]);

// Fields in a step become useful only after the preceding choice. A missing
// or optional prerequisite must never make a required field inaccessible.
const steps = new Map<string, readonly number[][]>([
  ["111", [[94], [95], [96, 65]]], // clothing
  ["119", [[108], [46, 107]]], // construction
]);

export function visiblePostingFields(category: string, main: Field[], value: (field: Field) => string) {
  const stages = electronicsLayout(category)?.steps ?? steps.get(category);
  if (!stages) return main;
  for (const [index, step] of stages.entries()) {
    const parent = main.find(field => field.id === step[0]);
    if (!parent?.required || value(parent)) continue;
    const later = stages.slice(index + 1).flat();
    // Preserve partially filled edits, even when the parent was removed from the catalogue.
    return main.filter(field => !later.includes(field.id) || value(field));
  }
  return main;
}

export function postingDetailsTitle(category: string) {
  if (category === "83") return "Qaraj haqqında";
  if (category === "48" || category === "116") return "Əşya haqqında";
  if (category === "94") return "Təlim haqqında";
  if (category === "86") return "Sistem haqqında";
  return isServiceCategory(category) ? "Xidmət haqqında" : "Əlavə məlumat";
}

export function hasOptionalDetails(category: string) {
  return isServiceCategory(category) || ["48", "116", "83"].includes(category);
}

export function groupPostingFields(fields: Field[], category = "") {
  const layout = electronicsLayout(category);
  const optionalGroup = !!layout || hasOptionalDetails(category);
  const main: Field[] = [], extra: Field[] = [];
  for (const f of fields) {
    const primary = f.required || layout?.first?.includes(f.id) || f.code === "contact_number"
      || (category === "86" && f.id === 86)
      || (!optionalGroup && (essentials.has(f.title)));
    (primary ? main : extra).push(f);
  }
  if (!optionalGroup && !main.length && extra.length) main.push(...extra.splice(0, 1));
  return { main, extra };
}

export function fieldText(editor: ListingEditorValues, field?: Field) {
  if (!field) return "";
  const answer = editor.valueForField(field);
  return field.options.find(o => o.index === answer)?.value ?? answer;
}

export function suggestedTitle(editor: ListingEditorValues, city: string) {
  const category = editor.draft.data.category;
  if (editor.generatedCover || editor.isLost) return "";
  const read = (id: number) => fieldText(editor, editor.fieldOptions.find(f => f.id === id));
  const byTitle = (title: string) => fieldText(editor, editor.fieldOptions.find(f => f.title === title));
  let parts: string[];
  if (category === "79" || category === "80") {
    const rooms = read(73), area = read(category === "79" ? 72 : 77);
    if (!rooms && !area) return "";
    const home = category === "79" ? "mənzil" : "həyət evi";
    parts = [rooms ? rooms + " otaqlı " + home : home, area && area + " m²", city];
  } else if (category === "81" && read(78)) {
    parts = [read(78) + " sot torpaq", city];
  } else if (category === "165" || category === "166") {
    parts = [byTitle("İxtisas"), city];
    if (!parts[0]) return "";
  } else {
    const brand = byTitle("Marka"), model = byTitle("Model");
    if (!brand || (!model && editor.fieldOptions.some(f => f.title === "Model"))) return "";
    const name = (category === "65" && brand === "Digər") || normalizeCatalogText(model).startsWith(normalizeCatalogText(brand.split(" ").at(-1)!))
      ? model : [brand, model].filter(Boolean).join(" ");
    parts = [name, category === "65" ? read(43) : category === "57" ? read(20) : ""];
  }
  const title = parts.filter(Boolean).join(", ");
  return title.length <= 100 ? title : "";
}

export function documentPair(fields: Field[], category: string) {
  const status = fields.find(f => attributeKey(f, category) === "deed");
  const document = fields.find(f => attributeKey(f, category) === "document_type");
  if (!status || !document || status.required || document.required) return;
  const has = (field: Field, key: string) => field.options.some(o => o.index === key && !o.disabled);
  if (has(status, "yes") && has(status, "no") && has(document, "deed")) return { status, document };
}
