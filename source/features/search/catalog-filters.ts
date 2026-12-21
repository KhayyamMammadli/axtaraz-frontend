import type { Listing } from "@/features/listings/data";
import type { ListingFieldOption } from "@/features/listings/edit-api";
import type { SearchFilters } from "./api";
import { binaryAttribute } from "@/features/listings/editor-attributes";
import { declaredDelivery, describedDelivery } from "./listing-delivery";
import { lostItemFields, matchesLostItem } from "./lost-item-filters";
import { matchesCatalogOption, normalizeCatalogText } from "./catalog-option-matching";
import { AGE_FIELD, ageLimits, isCatalogAttribute, LOST_ITEMS, usesCatalogForm } from "./catalog-scope";

type CatalogListing = Pick<Listing, "title" | "description" | "formFieldValues" | "rewardEnabled">;

export type CatalogFilter = {
  id: string;
  native?: number;
  label: string;
  kind: "choice" | "text" | "age";
  options: Record<string, string>;
};

const labels: Record<number, string> = {
  8: "Vəziyyət", 46: "Məhsul növü", 94: "Kim üçün", 100: "Cins",
  123: "Kim kimi axtarır?", 126: "Tədbir və səyahət növü",
  134: "İt cinsi", 136: "Pişik cinsi", 144: "Distant iş",
};

export function catalogFilters(categoryId: string, form: ListingFieldOption[]): CatalogFilter[] {
  if (categoryId === LOST_ITEMS) return lostItemFields.map(field => ({ ...field, kind: "choice" }));
  if (!usesCatalogForm(categoryId)) return [];
  return form.flatMap<CatalogFilter>(field => {
    const { id, type } = field;
    const common = { native: id, label: labels[id] ?? field.title };
    if (type === "field") {
      if (id === 125) return [{ ...common, id: AGE_FIELD, kind: "age", options: {} }];
      return [{ ...common, id: `text_${id}`, kind: "text", options: {} }];
    }
    if (type !== "select" && type !== "checkbox") return [];
    const binary = binaryAttribute(field);
    const options = type === "checkbox"
      ? { "1": binary?.yes ?? "Var", "0": binary?.no ?? "Yoxdur" }
      : Object.fromEntries(field.options.filter(option => !option.disabled).map(option => [option.index, option.value]));
    return Object.keys(options).length ? [{ ...common, id: `form_${id}`, kind: "choice", options }] : [];
  });
}

export function hasCatalogSelection(filters: SearchFilters) {
  return Boolean(filters.ranges?.[AGE_FIELD] || Object.keys(filters.attrs ?? {}).some(isCatalogAttribute));
}

// Local parameters must never be forwarded as indexed, numeric attributes.
export function withoutCatalogFilters(filters: SearchFilters): SearchFilters {
  if (!hasCatalogSelection(filters)) return filters;
  const attrs = Object.fromEntries(Object.entries(filters.attrs ?? {}).filter(([id]) => !isCatalogAttribute(id)));
  const ranges = { ...filters.ranges };
  delete ranges[AGE_FIELD];
  return { ...filters, attrs, ranges };
}

function booleanEvidence(id: number, title: string, description: string) {
  if (id === 9) return describedDelivery(title, description);
  const text = normalizeCatalogText(`${title} . ${description}`);
  if (id === 144) {
    if (/\b(?:distant|uzaqdan) (?:is )?(?:yoxdur|deyil|mumkun deyil)\b/.test(text)) return false;
    if (/\b(?:distant|remote|uzaqdan is|evden is)\b/.test(text)) return true;
    return undefined;
  }
  // Do not classify “yeni başlayanlar”, new components or a warranty as a new item.
  const used = /\b(?:islenmis|islenib|ikinci el|geyinilib|geyilib|surulub|yeni deyil)\b/.test(text);
  const fresh = /\b(?:yenidir|islenmeyib|istifade olunmayib|etiketi uzerindedir|yeni qutuda)\b/.test(text)
    || /(?:^|[.,;]\s*)yeni(?:[.,;]|$)/.test(text);
  return fresh === used ? undefined : fresh;
}

function matchesChoice(item: CatalogListing, field: CatalogFilter, selected: string[], raw: string) {
  const id = field.native;
  if (id === undefined) return false;
  if (id === 8 || id === 9 || id === 144) {
    if (raw) {
      const label = normalizeCatalogText(raw);
      if (id === 8 && (label === "yeni" || label === "islenmis" || label === "surulmus")) return selected.includes(label === "yeni" ? "1" : "0");
    }
    const flag = raw ? declaredDelivery(raw) : booleanEvidence(id, item.title, item.description ?? "");
    return flag !== undefined && selected.includes(flag ? "1" : "0");
  }
  return selected.some(value => {
    if (!Object.hasOwn(field.options, value)) return false;
    const label = field.options[value];
    if (raw) return raw === value || normalizeCatalogText(raw) === normalizeCatalogText(label);
    return matchesCatalogOption(id, label, item.title, item.description ?? "");
  });
}

export function catalogMatcher(filters: SearchFilters, fields: CatalogFilter[]) {
  const attrs = filters.attrs ?? {};
  if (filters.categoryId === LOST_ITEMS) return (item: CatalogListing) => matchesLostItem(item, attrs);
  const selected = fields.filter(field => attrs[field.id]?.length || filters.ranges?.[field.id]);
  // An old URL can refer to a field removed from the current form.
  const activeKeys = [...Object.keys(attrs).filter(isCatalogAttribute), ...(filters.ranges?.[AGE_FIELD] ? [AGE_FIELD] : [])];
  if (activeKeys.some(key => !selected.some(field => field.id === key))) return () => false;
  return (item: CatalogListing) => selected.every(field => {
    if (field.native === undefined) return false;
    const raw = String(item.formFieldValues?.[field.native] ?? "").trim();
    if (field.kind === "age") {
      const age = raw || normalizeCatalogText(item.title).match(/\b(\d{2})\s*yas(?:li|inda)?\b/)?.[1];
      const range = filters.ranges?.[field.id];
      return !!age && /^\d{2}$/.test(age) && Number(age) >= Number(range?.min ?? ageLimits.min)
        && Number(age) <= Number(range?.max ?? ageLimits.max);
    }
    if (field.kind === "text") {
      const words = normalizeCatalogText(raw || `${item.title} ${item.description ?? ""}`).split(/[^\p{L}\p{N}]+/u);
      const terms = normalizeCatalogText(attrs[field.id][0]).match(/[\p{L}\p{N}]+/gu);
      return !!terms?.every(term => words.some(word => word === term || (term.length >= 3 && !/\d/.test(term) && word.startsWith(term))));
    }
    return matchesChoice(item, field, attrs[field.id], raw);
  });
}
