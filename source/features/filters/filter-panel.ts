import { availableChoices, fieldIsVisible, type FilterValues } from "./filter-selection";
import { normalizeFilterNumber } from "@/features/search/filter-number";
import { priceRangeError, removePriceLabel } from "@/features/search/price-range";

const listingOptions: Record<string, string[]> = {
  sort: ["Ən çox satılanlar", "Ən yenilər", "Ən köhnələr", "Ən ucuz", "Ən bahalı", "Endirimli məhsullar", "Tövsiyə olunanlar"],
  category: ["Hamısı", "Yataq otağı mebeli", "Düşərgə və Haykinq", "Yataq dəstləri", "Qonaq otağı mebeli", "RV mebel", "Körpə və uşaq mebelləri", "Veranda mebel", "Mətbəx mebeli", "Ofis mebeli", "Bağ mebeli"],
  color: ["Hamısı", "Qara", "Ağ", "Göy", "Yaşıl", "Qırmızı", "Boz", "Qəhvəyi", "Qızılı", "Gümüşü"],
  age: ["Hamısı", "0–3 yaş", "Uşaqlar üçün", "Yeniyetmələr üçün", "Böyüklər üçün", "Ailə üçün", "Universal"],
  material: ["Hamısı", "Taxta", "Metal", "Parça", "Dəri", "Plastik", "Şüşə"],
  operation: ["Hamısı", "Avtomatik", "Mexaniki", "Elektron", "Pult ilə idarə", "Sensorlu idarə", "Smart rejim"],
  battery: ["Hamısı", "2000 mAh-a qədər", "2000–4000 mAh", "4000 mAh-dan çox"],
};
export const colors = ["#929292","#1717f5","#f1f2f3","#111111","#07820b","#f3f0d7","#ffeb00","#ff9800","#ffb5c4","#f20c0c","#b9362e","#8d13aa","#8ca4d5","#128c8c"];

/** Range fields accept only numbers. Set integerRange for units that cannot be fractional. */
export type FilterField = {
  status?: string;
  retry?: () => void;
  key: string;
  label: string;
  description?: string;
  options: string[];
  valueLabels?: Record<string, string>;
  icon?: "sort" | "credit" | "delivery" | "discount" | "category" | "author" | "popularity" | "location";
  allOption?: string;
  multiple?: boolean;
  batchChoices?: boolean;
  type?: "colors" | "price" | "range" | "text";
  expandable?: boolean;
  searchable?: boolean;
  toolbar?: boolean;
  swatches?: string[];
  suggestions?: string[];
  rangeHint?: { min?: string; max?: string };
  rangeUnit?: string;
  integerRange?: boolean;
  rangeMinimum?: number;
  rangeMaximum?: number;
  rangeChoicesKey?: string;
  compactChoices?: boolean;
  visibleWhen?: { key: string; value?: string; values?: readonly string[]; excludedValue?: string; allowEmpty?: boolean; preserveOrphan?: boolean };
  conflicts?: Readonly<Record<string, readonly string[]>>;
  combinations?: Record<string, Record<string, string[]>[]>;
  dependencies?: { key: string; choices: Readonly<Record<string, readonly string[]>>; matchRequired?: boolean }[];
};
export type FilterConfig = {
  fields: FilterField[];
  defaults?: Record<string, string[]>;
  booleanGroup?: string[];
  drawerFields?: FilterField[];
  locationGroup?: { details: readonly string[] };
  advancedDrawer?: { label: string; keys: ReadonlySet<string> };
  mobileListings?: { productTypeKey?: string; scopeKey?: string; priorityFieldKey?: string; sortInResults?: boolean; toolbarOrder?: readonly string[] };
};
export type FilterRanges = Record<string, { min: string; max: string }>;
export const listingFilterConfig: FilterConfig = {
  fields: Object.entries(listingOptions).map<FilterField>(([key, options]) => ({key, options, label: ({sort:"Çeşidlə",category:"Kateqoriya",color:"Rəng",age:"Yaş qrupu",material:"Əsas material",operation:"Əməliyyat rejimi",battery:"Batareyanın xüsusiyyəti"} as Record<string,string>)[key], multiple:key !== "sort", expandable:key === "category", type:key === "color" ? "colors" : undefined})).concat([{key:"price",label:"Qiymət",options:[],multiple:false,expandable:false,type:"price",toolbar:false}] as FilterField[])
};

export function choiceLabel(field: FilterField, value: string) {
  const label = field.valueLabels?.[value];
  if (typeof label === "string") return label;
  const colorIndex = colors.indexOf(value);
  return field.type === "colors" && !field.swatches && colorIndex >= 0 ? field.options[colorIndex + 1] ?? value : value;
}

function fieldHasControls(field: FilterField, values: FilterValues) {
  if (field.type === "text" || field.type === "price" || field.type === "range" || values[field.key]?.length) return true;
  if (field.type === "colors") return Boolean((field.swatches ?? field.options).length);
  return availableChoices(field, values).some(option => option !== (field.allOption ?? "Hamısı"));
}

export function priceUnit(values: FilterValues) {
  const period = values.a70;
  return period?.length === 1 ? ({ daily: "₼/gün", monthly: "₼/ay" }[period[0]] ?? "₼") : "₼";
}

export function rangeText(field: FilterField, { min, max }: { min: string; max: string }, values: FilterValues) {
  const unit = field.type === "price" ? priceUnit(values) : field.rangeUnit;
  const format = (number: string) => {
    const value = number.replace(".", ",");
    return unit ? `${value} ${unit}` : value;
  };
  if (min && max) return `${format(min)} – ${format(max)}`;
  return min ? `Minimum ${format(min)}` : `Maksimum ${format(max)}`;
}

export function rangeError(field: FilterField, range?: FilterRanges[string]) {
  if (!range) return undefined;
  if (field.type === "price") return priceRangeError(range, field.label);
  const format = field.integerRange ? "integer" : "decimal";
  const min = normalizeFilterNumber(range.min, format);
  const max = normalizeFilterNumber(range.max, format);
  if ((range.min.trim() && min === undefined) || (range.max.trim() && max === undefined)) {
    return field.integerRange ? "Tam ədəd yazın." : "Dəyəri rəqəmlə yazın.";
  }
  const minimum = field.rangeMinimum;
  if (minimum !== undefined && [min, max].some(value => value !== undefined && Number(value) < minimum)) {
    return `Ən azı ${minimum} yazın.`;
  }
  const maximum = field.rangeMaximum;
  if (maximum !== undefined && [min, max].some(value => value !== undefined && Number(value) > maximum)) {
    return `Ən çox ${maximum} yazın.`;
  }
  if (min !== undefined && max !== undefined && Number(min) > Number(max)) return "Minimum dəyər maksimumdan böyükdür.";
}

export function withoutRange(ranges: FilterRanges, key: string) {
  const next = { ...ranges };
  delete next[key];
  return next;
}

type Selection = { values: FilterValues; ranges: FilterRanges };

/** A changed range clears only the draft. An unchanged one removes the applied filter too. */
export function quickRangeReset(quickRangeField: FilterField | undefined,
  { values, ranges }: Selection, { values: drawerValues, ranges: drawerRanges }: Selection,
) {
  const draftRange = quickRangeField && drawerRanges[quickRangeField.key];
  const appliedRange = quickRangeField && ranges[quickRangeField.key];
  const quickChoices = quickRangeField?.rangeChoicesKey;
  const draftQuickChoices = quickChoices ? drawerValues[quickChoices] ?? [] : [];
  const appliedQuickChoices = quickChoices ? values[quickChoices] ?? [] : [];
  const hasDraftRange = Boolean(draftRange?.min || draftRange?.max || draftQuickChoices.length);
  const hasAppliedRange = Boolean(appliedRange?.min || appliedRange?.max || appliedQuickChoices.length);
  const draftMatchesApplied = (draftRange?.min ?? "") === (appliedRange?.min ?? "")
    && (draftRange?.max ?? "") === (appliedRange?.max ?? "")
    && draftQuickChoices.length === appliedQuickChoices.length && draftQuickChoices.every(choice => appliedQuickChoices.includes(choice));
  const removesAppliedRange = hasAppliedRange && (!hasDraftRange || draftMatchesApplied);
  const removeRangeLabel = quickRangeField?.type === "price" ? removePriceLabel(quickRangeField.label) : quickRangeField?.integerRange ? "Seçimi sil" : "Sahəni sil";
  const rangeResetLabel = removesAppliedRange ? removeRangeLabel : hasDraftRange ? "Təmizlə" : undefined;
  return { quickChoices, removesAppliedRange, rangeResetLabel };
}

/** Toolbar and chips reflect the applied filters, while drawer visibility follows unsaved changes. */
export function filterPanel(config: FilterConfig, { values, ranges }: Selection,
  { values: drawerValues, ranges: drawerRanges }: Selection, advancedOpen: boolean,
) {
  const { mobileListings, locationGroup, advancedDrawer } = config;
  const toolbarFields = config.fields.filter(field => field.toolbar !== false && fieldIsVisible(field, values) && fieldHasControls(field, values));
  const sortInResults = mobileListings?.sortInResults;
  const priceField = mobileListings ? config.fields.find(field => field.type === "price") : undefined;
  const rangeErrors = new Map(config.fields.flatMap(field => {
    const error = rangeError(field, drawerRanges[field.key]);
    return error ? [[field.key, error] as const] : [];
  }));
  const hasRangeError = Boolean(rangeErrors.size);
  const sortField = mobileListings ? toolbarFields.find(field => field.key === "sort") : undefined;
  const productTypeField = mobileListings?.productTypeKey ? toolbarFields.find(field => field.key === mobileListings.productTypeKey) : undefined;
  const priorityField = mobileListings?.priorityFieldKey ? toolbarFields.find(field => field.key === mobileListings.priorityFieldKey) : undefined;
  const dependentQuickFields = toolbarFields.filter(field => field.visibleWhen?.key === priorityField?.key && field.visibleWhen);
  const orderedToolbarFields = mobileListings?.toolbarOrder
    ? mobileListings.toolbarOrder.flatMap(key => {
      const field = config.fields.find(item => item.key === key);
      return field && fieldIsVisible(field, values) && fieldHasControls(field, values) ? [field] : [];
    })
    : [
      ...[priorityField, ...dependentQuickFields, priceField, productTypeField].filter((field): field is FilterField => Boolean(field)),
      ...toolbarFields.filter(field => field !== priorityField && field !== productTypeField && field !== priceField
        && !(sortInResults && field === sortField) && !dependentQuickFields.includes(field)),
    ];
  const rangeChoiceFields = new Set(config.fields.flatMap(field => field.rangeChoicesKey ? [field.rangeChoicesKey] : []));
  const scopeField = config.fields.find(field => field.key === mobileListings?.scopeKey && values[field.key]?.length);
  const scopedValues = scopeField ? { [scopeField.key]: values[scopeField.key] } : {};
  const appliedFields = config.fields.filter(field => field.key !== scopeField?.key && field.key !== sortField?.key);
  const selectedValues = appliedFields.flatMap(field => (values[field.key] ?? []).map(value => ({ field, value })));
  const selectedRanges = appliedFields.flatMap(field => {
    const range = ranges[field.key];
    return range && (range.min || range.max) ? [{ field, range }] : [];
  });
  const activeFilterCount = new Set([...selectedValues, ...selectedRanges].map(({ field }) => field.key)).size;
  const drawerFields = (config.drawerFields ?? config.fields)
    .filter(field => field.key !== scopeField?.key && !config.booleanGroup?.includes(field.key)
      && !rangeChoiceFields.has(field.key) && !locationGroup?.details.includes(field.key) && fieldIsVisible(field, drawerValues)
      && (field.status || fieldHasControls(field, drawerValues)));
  if (mobileListings && !advancedDrawer) {
    const fieldPriority = (field: FilterField) => {
      if (field.key === priorityField?.key) return 0;
      if (field.visibleWhen?.key === priorityField?.key && field.visibleWhen) return 1;
      if (field.type === "price") return 2;
      return field.key === productTypeField?.key ? 3 : 4;
    };
    drawerFields.sort((first, second) => fieldPriority(first) - fieldPriority(second));
  }
  const advancedFields = advancedDrawer ? drawerFields.filter(field => advancedDrawer.keys.has(field.key)) : [];
  const primaryFields = advancedDrawer ? drawerFields.filter(field => !advancedDrawer.keys.has(field.key)) : drawerFields;
  const advancedCount = advancedFields.filter(({ key, rangeChoicesKey }) =>
    drawerValues[key]?.length || drawerRanges[key]?.min || drawerRanges[key]?.max || (rangeChoicesKey && drawerValues[rangeChoicesKey]?.length)).length;
  const hasAdvancedError = advancedFields.some(({ key }) => rangeErrors.has(key));
  const showingAdvanced = advancedOpen && advancedFields.length > 0;
  const hasHiddenRangeError = showingAdvanced ? primaryFields.some(({ key }) => rangeErrors.has(key)) : hasAdvancedError;
  return {
    sortField, priceField, orderedToolbarFields, rangeChoiceFields, scopeField, scopedValues,
    selectedValues, selectedRanges, activeFilterCount, rangeErrors, hasRangeError,
    advancedFields, primaryFields, advancedCount, showingAdvanced, hasHiddenRangeError,
  };
}

export function visibleLocationDetails(config: FilterConfig, drawerValues: FilterValues, locationDetailKey?: string) {
  const { locationGroup } = config;
  const locationDetails = locationGroup?.details.flatMap(key => {
    const field = config.fields.find(candidate => candidate.key === key);
    return field && fieldIsVisible(field, drawerValues) && (field.status || fieldHasControls(field, drawerValues)) ? [field] : [];
  }) ?? [];
  const activeLocationDetail = locationDetails.find(field => field.key === locationDetailKey)
    ?? locationDetails.find(field => drawerValues[field.key]?.length) ?? locationDetails[0];
  return { locationDetails, activeLocationDetail };
}
