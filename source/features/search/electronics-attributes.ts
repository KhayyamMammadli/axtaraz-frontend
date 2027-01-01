import type { ListingFieldOption } from "@/features/listings/edit-api";
import { phoneFilterDefaults } from "@/features/listings/phone-specifications";
import { normalizeCatalogText } from "./catalog-option-matching";
import { discoveryFields, type DiscoveryEvidence } from "./discovery-filters";
import { PHONE_CATEGORY, TABLET_CATEGORY } from "./phone-specs";

type Values = Record<number, string | number> | undefined;
type Control = { id: string; label: string; native?: number };

// Some published forms omit the attribute code. Only match labels in this
// category, including the optional measurement unit in the editor's label.
export function electronicsFieldKey(category: string | undefined, controls: readonly Control[], field: ListingFieldOption) {
  if (!controls.length) return;
  const local = controls.find(control => control.native === field.id);
  if (local) return local.id;
  const key = field.code?.startsWith("attr_") ? field.code.slice(5).split("__")[0] : undefined;
  const discovery = discoveryFields(category).find(f => key ? f.id === key :
    f.label === field.title || (f.unit && f.label + ", " + f.unit === field.title));
  if (discovery) return discovery.id;
  return controls.find(control => !control.native && (key ? control.id === key :
    control.label === field.title || (control.id === "el_screen" && control.label + ", düym" === field.title)))?.id;
}

export function electronicsAttributes(category: string | undefined, controls: readonly Control[], catalog: readonly ListingFieldOption[]) {
  const fields = new Map<string, ListingFieldOption>();
  for (const field of catalog) {
    if (controls.some(control => control.native === field.id)) continue;
    const code = electronicsFieldKey(category, controls, field);
    if (code) fields.set(code, field);
  }

  function answer(values: Values, key: string) {
    const field = fields.get(key);
    if (!field) return;
    const raw = values?.[field.id]?.toString().trim();
    if (!raw) return;
    if (!field.options.length) return raw;
    return field.options.find(o => o.index === raw)?.value ?? field.options.find(o => o.value === raw)?.value;
  }

  function discovery(values: Values, title: string, brand?: string, model?: string): DiscoveryEvidence {
    const answers = new Map<string, string>();
    for (const key of fields.keys()) {
      if (key.startsWith("el_")) continue;
      const value = answer(values, key);
      if (value) answers.set(key, value);
    }
    return { answers, defaults: deviceDefaults(category, title, brand, model) };
  }

  return { answer, discovery };
}

// Resolve a single, complete catalogue name. Do not treat an accessory,
// a replica or a different model variant as a factory configuration.
function deviceDefaults(category: string | undefined, title: string, brand?: string, model?: string) {
  if (category !== PHONE_CATEGORY && category !== TABLET_CATEGORY) return;
  const text = normalizeCatalogText(title);
  if (/\b(?:kopiya|replika|replica|copy|klon|clone|ucun|qabi?|kabro|aksesuar|ehtiyat hisseleri)\b/.test(text)) return;
  if (category === TABLET_CATEGORY) {
    if ((!brand || brand === "Apple") && /\bipad\b/.test(normalizeCatalogText(model || text))) return { os: "iPadOS / iOS" };
    return;
  }
  if (!brand) return;
  if (model) {
    if (/\b(?:pro|plus|mini|ultra|lite|fe|max|promax)\b/.test(text) &&
      !/\b(?:pro|plus|mini|ultra|lite|fe|max)\b|\+$/.test(normalizeCatalogText(model))) return;
    return phoneFilterDefaults(brand, model);
  }
  if (/\b(?:ve ya|yaxud|or)\b/.test(text)) {
    if (brand === "Apple" && /^((apple )?iphone )?\d{1,2} (ve ya|yaxud|or) \d{1,2}\b/.test(text)) return { os: "iOS" };
    return;
  }
}
