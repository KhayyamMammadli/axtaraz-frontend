"use client";

import { SearchMark } from "@/components/search-mark";
import { LoadingSpinner } from "@/components/loading-spinner";
import { useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, ChevronLeft, ChevronRight, Plus, SlidersHorizontal, X, ArrowDownWideNarrow, Percent, Truck, Tag, Folder, MapPin, UserRound, Flame } from "lucide-react";
import styles from "./search-filters.module.css";
import { normalizeFilterNumber } from "@/features/search/filter-number";
import { priceRangeError } from "@/features/search/price-range";
import { QuickPriceFilter } from "./quick-price-filter";
import { NumericFilterInput } from "./numeric-filter-input";

const listingOptions: Record<string, string[]> = {
  sort: ["Ən çox satılanlar", "Ən yenilər", "Ən köhnələr", "Ən ucuz", "Ən bahalı", "Endirimli məhsullar", "Tövsiyə olunanlar"],
  category: ["Hamısı", "Yataq otağı mebeli", "Düşərgə və Haykinq", "Yataq dəstləri", "Qonaq otağı mebeli", "RV mebel", "Körpə və uşaq mebelləri", "Veranda mebel", "Mətbəx mebeli", "Ofis mebeli", "Bağ mebeli"],
  color: ["Hamısı", "Qara", "Ağ", "Göy", "Yaşıl", "Qırmızı", "Boz", "Qəhvəyi", "Qızılı", "Gümüşü"],
  age: ["Hamısı", "0–3 yaş", "Uşaqlar üçün", "Yeniyetmələr üçün", "Böyüklər üçün", "Ailə üçün", "Universal"],
  material: ["Hamısı", "Taxta", "Metal", "Parça", "Dəri", "Plastik", "Şüşə"],
  operation: ["Hamısı", "Avtomatik", "Mexaniki", "Elektron", "Pult ilə idarə", "Sensorlu idarə", "Smart rejim"],
  battery: ["Hamısı", "2000 mAh-a qədər", "2000–4000 mAh", "4000 mAh-dan çox"],
};
const colors = ["#929292","#1717f5","#f1f2f3","#111111","#07820b","#f3f0d7","#ffeb00","#ff9800","#ffb5c4","#f20c0c","#b9362e","#8d13aa","#8ca4d5","#128c8c"];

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
  rangeHint?: { min?: string; max?: string };
  rangeUnit?: string;
  integerRange?: boolean;
  rangeMinimum?: number;
  rangeMaximum?: number;
  rangeChoicesKey?: string;
  compactChoices?: boolean;
  visibleWhen?: { key: string; value?: string; excludedValue?: string; allowEmpty?: boolean };
  conflicts?: Readonly<Record<string, readonly string[]>>;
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
type FilterValues = Record<string, string[]>;
type GetPreviewCount = (values: FilterValues, ranges: FilterRanges, signal: AbortSignal) => Promise<number>;
const icons = { sort: ArrowDownWideNarrow, credit: Percent, delivery: Truck, discount: Tag, category: Folder, location: MapPin, author: UserRound, popularity: Flame };
export const listingFilterConfig: FilterConfig = {
  fields: Object.entries(listingOptions).map<FilterField>(([key, options]) => ({key, options, label: ({sort:"Çeşidlə",category:"Kateqoriya",color:"Rəng",age:"Yaş qrupu",material:"Əsas material",operation:"Əməliyyat rejimi",battery:"Batareyanın xüsusiyyəti"} as Record<string,string>)[key], multiple:key !== "sort", expandable:key === "category", type:key === "color" ? "colors" : undefined})).concat([{key:"price",label:"Qiymət",options:[],multiple:false,expandable:false,type:"price",toolbar:false}] as FilterField[])
};

function choiceLabel(field: FilterField, value: string) {
  const label = field.valueLabels?.[value];
  if (typeof label === "string") return label;
  const colorIndex = colors.indexOf(value);
  return field.type === "colors" && !field.swatches && colorIndex >= 0 ? field.options[colorIndex + 1] ?? value : value;
}

function withFilterValues(values: Record<string, string[]>, key: string, selected: string[]) {
  const next = { ...values };
  if (selected.length) next[key] = selected;
  else delete next[key];
  return next;
}

function toggleFilterValue(values: Record<string, string[]>, field: FilterField, option: string) {
  const selected = values[field.key] ?? [];
  if (option === (field.allOption ?? "Hamısı")) return withFilterValues(values, field.key, []);
  if (selected.includes(option)) return withFilterValues(values, field.key, selected.filter(value => value !== option));
  const retained = selected.filter(value => !field.conflicts?.[option]?.includes(value));
  return withFilterValues(values, field.key, field.multiple ? [...retained, option] : [option]);
}

function isCompatibleChoice(field: FilterField, option: string, values: FilterValues) {
  if (option === (field.allOption ?? "Hamısı")) return true;
  return (field.dependencies ?? []).every(({ key, choices, matchRequired }) => {
    const parents = values[key];
    if (!parents?.length) return true;
    if (!Object.hasOwn(choices, option)) return !matchRequired;
    return choices[option].some(value => parents.includes(value));
  });
}

function availableChoices(field: FilterField, values: FilterValues) {
  if (!field.dependencies?.length) return field.options;
  const selected = values[field.key] ?? [];
  const options = field.options.filter(option => selected.includes(option) || isCompatibleChoice(field, option, values));
  const allOnly = options.length === 1 && options[0] === (field.allOption ?? "Hamısı");
  return allOnly && field.dependencies.some(dependency => dependency.matchRequired) ? [] : options;
}

function fieldIsVisible(field: FilterField, values: FilterValues) {
  const requirement = field.visibleWhen;
  if (!requirement) return true;
  const selected = values[requirement.key] ?? [];
  if (!selected.length) return requirement.allowEmpty === true;
  if (requirement.excludedValue && selected.includes(requirement.excludedValue)) return false;
  return requirement.value === undefined || selected.includes(requirement.value);
}

function fieldHasControls(field: FilterField, values: FilterValues) {
  if (field.type === "text" || field.type === "price" || field.type === "range" || values[field.key]?.length) return true;
  if (field.type === "colors") return Boolean((field.swatches ?? field.options).length);
  return availableChoices(field, values).some(option => option !== (field.allOption ?? "Hamısı"));
}

function clearIncompatibleChoices(fields: FilterField[], values: FilterValues, changedKey: string) {
  let next = values;
  const changes = [changedKey];
  for (let index = 0; index < changes.length; index++) {
    const parent = changes[index];
    for (const field of fields) {
      const selected = next[field.key];
      if (!selected?.length || (!field.dependencies?.some(dependency => dependency.key === parent) && field.visibleWhen?.key !== parent)) continue;
      const compatible = fieldIsVisible(field, next) ? selected.filter(value => isCompatibleChoice(field, value, next)) : [];
      if (compatible.length === selected.length) continue;
      next = withFilterValues(next, field.key, compatible);
      changes.push(field.key);
    }
  }
  return next;
}

function rangeText(field: FilterField, { min, max }: { min: string; max: string }) {
  const unit = field.type === "price" ? "₼" : field.rangeUnit;
  const format = (value: string) => unit ? `${value} ${unit}` : value;
  if (min && max) return `${format(min)} – ${format(max)}`;
  return min ? `Minimum ${format(min)}` : `Maksimum ${format(max)}`;
}

function rangeError(field: FilterField, range?: FilterRanges[string]) {
  if (!range) return undefined;
  if (field.type === "price") return priceRangeError(range);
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

function withoutRange(ranges: FilterRanges, key: string) {
  const next = { ...ranges };
  delete next[key];
  return next;
}

function restoreSortFocus(trigger: HTMLButtonElement, afterNavigation: boolean) {
  trigger.focus({ preventScroll: true });
  if (!afterNavigation) return;

  // Changing the listing URL remounts the filter bar, including its focused button.
  const layout = trigger.dataset.listingSortTrigger;
  const observer = new MutationObserver(() => {
    if (trigger.isConnected) return;
    stop();
    if (document.activeElement === document.body) {
      document.querySelector<HTMLButtonElement>(`[data-listing-sort-trigger="${layout}"]`)?.focus({ preventScroll: true });
    }
  });
  const timer = window.setTimeout(stop, 12000);
  function stop() {
    observer.disconnect();
    window.clearTimeout(timer);
    document.removeEventListener("focusin", stop);
  }
  document.addEventListener("focusin", stop);
  observer.observe(document.body, { childList: true, subtree: true });
}
/**
 * initialValues / initialRanges: the selection to start from (e.g. read from the URL).
 * onApply: called with the selection when an option of a toolbar menu is picked, and when the drawer is applied or reset.
 */
export function SearchFilterBar({ resultCount = 0, config = listingFilterConfig, showDesktopCount = false, initialValues, initialRanges, onApply, getPreviewCount, priceFormParams }: {
  resultCount?: number;
  showDesktopCount?: boolean;
  config?: FilterConfig;
  initialValues?: FilterValues;
  initialRanges?: FilterRanges;
  onApply?: (values: FilterValues, ranges: FilterRanges) => void;
  getPreviewCount?: GetPreviewCount;
  priceFormParams?: readonly (readonly [string, string])[];
}) {
  const quickPriceId = useId();
  const advancedDrawerId = useId();
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [drawer, setDrawer] = useState<string | null>(null);
  const [choosingRegion, setChoosingRegion] = useState(false);
  const [locationDetailKey, setLocationDetailKey] = useState<string>();
  const [active, setActive] = useState<string | null>(null);
  const [values, setValues] = useState<FilterValues>(initialValues ?? config.defaults ?? {});
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [ranges, setRanges] = useState<FilterRanges>(initialRanges ?? {});
  // The drawer edits a copy of the applied filters: the toolbar changes only when the drawer is applied, closing it drops the copy
  const [drawerValues, setDrawerValues] = useState<FilterValues>({});
  const [drawerRanges, setDrawerRanges] = useState<FilterRanges>({});
  const [preview, setPreview] = useState<{ values: FilterValues; ranges: FilterRanges; count: number } | null>(null);
  const previewFetcherRef = useRef(getPreviewCount);
  const hasPreview = Boolean(getPreviewCount);
  const previewCount = preview?.values === drawerValues && preview?.ranges === drawerRanges ? preview.count : undefined;
  const setRange = (key: string, side: "min" | "max", value: string) => setDrawerRanges(current => ({ ...current, [key]: { min: current[key]?.min ?? "", max: current[key]?.max ?? "", [side]: value } }));
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);
  const [menuPosition, setMenuPosition] = useState<{left:number;top:number;width:number;maxHeight:number}|null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const filterButtonRef = useRef<HTMLButtonElement>(null);
  const mobileSortButtonRef = useRef<HTMLButtonElement>(null);
  const buttonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const menuTriggerRef = useRef<HTMLButtonElement>(null);
  const menuOpenedByKeyboard = useRef(false);
  const drawerCloseRef = useRef<HTMLButtonElement>(null);
  const locationRegionRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLElement>(null);
  const drawerBodyRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuSearchRef = useRef<HTMLInputElement>(null);
  const [menuQuery, setMenuQuery] = useState("");
  const [drawerQueries, setDrawerQueries] = useState<Record<string, string>>({});
  const [menuActive, setMenuActive] = useState(0);
  const activeField = config.fields.find(field => field.key === active);
  const activeOptions = activeField ? availableChoices(activeField, values) : [];
  const activeOptionCount = activeOptions.length;
  const toolbarFields = config.fields.filter(field => field.toolbar !== false && fieldIsVisible(field, values) && fieldHasControls(field, values));
  const mobileListings = config.mobileListings;
  const sortInResults = mobileListings?.sortInResults;
  const advancedDrawer = config.advancedDrawer;
  const locationGroup = config.locationGroup;
  const locationField = locationGroup && config.fields.find(field => field.key === "location");
  const quickLocation = Boolean(locationGroup && drawer === "location");
  const locationKeys = locationGroup ? ["location", ...locationGroup.details] : [];
  const locationCount = locationKeys.filter(key => values[key]?.length).length;
  const hasMobileListings = Boolean(mobileListings);
  const priceField = mobileListings ? config.fields.find(field => field.type === "price") : undefined;
  const quickRangeField = config.fields.find(field => field.key === drawer && (field.type === "price" || field.type === "range"));
  const quickChoiceField = config.fields.find(field => field.key === drawer && field.batchChoices);
  const compactDrawer = Boolean(quickRangeField || quickChoiceField);
  const drawerTitle = quickRangeField?.label ?? quickChoiceField?.label ?? (quickLocation ? "Yerləşmə" : "Filtrlər");
  const drawerId = quickRangeField ? "filter-range-dialog" : quickChoiceField ? "filter-choice-dialog"
    : quickLocation ? "filter-location-dialog" : undefined;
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
  const removeRangeLabel = quickRangeField?.type === "price" ? "Qiyməti sil" : quickRangeField?.integerRange ? "Seçimi sil" : "Sahəni sil";
  const rangeResetLabel = removesAppliedRange ? removeRangeLabel : hasDraftRange ? "Təmizlə" : undefined;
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
  const locationDetails = locationGroup?.details.flatMap(key => {
    const field = config.fields.find(candidate => candidate.key === key);
    return field && fieldIsVisible(field, drawerValues) && (field.status || fieldHasControls(field, drawerValues)) ? [field] : [];
  }) ?? [];
  const activeLocationDetail = locationDetails.find(field => field.key === locationDetailKey)
    ?? locationDetails.find(field => drawerValues[field.key]?.length) ?? locationDetails[0];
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
  const menuRendered = !!menuPosition;
  useEffect(() => { previewFetcherRef.current = getPreviewCount; }, [getPreviewCount]);
  useEffect(() => {
    if (!drawer || !hasPreview || hasRangeError) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const count = await previewFetcherRef.current?.(drawerValues, drawerRanges, controller.signal);
        if (!controller.signal.aborted && typeof count === "number" && Number.isFinite(count) && count >= 0) {
          setPreview({ values: drawerValues, ranges: drawerRanges, count });
        }
      } catch {
        // Filtering remains available if an optional preview fails.
      }
    }, 300);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [drawer, drawerRanges, drawerValues, hasPreview, hasRangeError]);
  useEffect(() => {
    if (!active || !menuRendered) return;
    if (hasMobileListings && !menuOpenedByKeyboard.current && window.matchMedia("(pointer: coarse)").matches) {
      const menu = menuRef.current;
      (menu?.querySelector<HTMLButtonElement>("[aria-selected=true]") ?? menu?.querySelector<HTMLButtonElement>("[role=option]"))?.focus({ preventScroll: true });
    } else menuSearchRef.current?.focus({ preventScroll: true });
  }, [active, hasMobileListings, menuRendered]);
  useEffect(() => {
    const node = scrollRef.current;
    if (!node) return;
    const update = () => { setCanLeft(node.scrollLeft > 2); setCanRight(node.scrollLeft + node.clientWidth < node.scrollWidth - 2); };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    if (node.firstElementChild) observer.observe(node.firstElementChild);
    node.addEventListener("scroll", update);
    return () => { observer.disconnect(); node.removeEventListener("scroll", update); };
  }, []);
  useEffect(() => {
    if (!drawer) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const button = drawer === "filters" ? filterButtonRef.current : buttonRefs.current[drawer];
    drawerCloseRef.current?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = previous;
      button?.focus({ preventScroll: true });
    };
  }, [drawer]);
  useEffect(() => {
    if (!active) { setMenuPosition(null); return; }
    const updatePosition = () => {
      const rect = menuTriggerRef.current?.getBoundingClientRect();
      if (!rect?.width) { setActive(null); return; }
      const width = Math.min(Math.max(rect.width, 230), window.innerWidth - 16);
      const idealHeight = Math.min(420, activeOptionCount * 42 + 18 + 52);
      const below = window.innerHeight - rect.bottom - 8;
      const openBelow = below >= Math.min(idealHeight, 190) || rect.top < idealHeight + 16;
      const maxHeight = Math.max(100, Math.min(idealHeight, openBelow ? below : rect.top - 8));
      const top = openBelow ? rect.bottom + 3 : rect.top - maxHeight - 3;
      const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));
      setMenuPosition({left, top:Math.max(8,top), width, maxHeight});
    };
    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    const closeOnOutside = (event: PointerEvent) => {
      const target = event.target as Node;
      if (menuRef.current?.contains(target) || menuTriggerRef.current?.contains(target)) return;
      setActive(null);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setActive(null);
      menuTriggerRef.current?.focus({ preventScroll: true });
    };
    document.addEventListener("pointerdown", closeOnOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
      document.removeEventListener("pointerdown", closeOnOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [active, activeOptionCount]);

  function openDrawer(next: string) {
    setDrawerValues(values);
    setDrawerRanges(ranges);
    setDrawerQueries({});
    setChoosingRegion(!values.location?.length);
    setLocationDetailKey(undefined);
    setAdvancedOpen(false);
    setPreview(null);
    setDrawer(next);
    setActive(null);
  }

  function toggleMenu(key: string, trigger: HTMLButtonElement, fromKeyboard: boolean) {
    if (active === key) {
      setActive(null);
      return;
    }
    setMenuPosition(null);
    setMenuQuery("");
    setMenuActive(0);
    menuTriggerRef.current = trigger;
    menuOpenedByKeyboard.current = fromKeyboard;
    setActive(key);
  }

  function applyFilters(nextValues: FilterValues, nextRanges: FilterRanges) {
    setValues(nextValues);
    setRanges(nextRanges);
    setActive(null);
    onApply?.(nextValues, nextRanges);
  }

  function setValue(field: FilterField, value: string) {
    const next = toggleFilterValue(values, field, value);
    applyFilters(clearIncompatibleChoices(config.fields, next, field.key), ranges);
    const trigger = menuTriggerRef.current;
    if (trigger && field.key === sortField?.key) restoreSortFocus(trigger, Boolean(onApply));
    else trigger?.focus({ preventScroll: true });
  }

  function removeValue(field: FilterField, value: string) {
    const next = withFilterValues(values, field.key, (values[field.key] ?? []).filter(item => item !== value));
    applyFilters(clearIncompatibleChoices(config.fields, next, field.key), ranges);
    const trigger = buttonRefs.current[field.key];
    (trigger?.getClientRects().length ? trigger : filterButtonRef.current)?.focus({ preventScroll: true });
  }

  function removeRange(key: string) {
    applyFilters(values, withoutRange(ranges, key));
    filterButtonRef.current?.focus({ preventScroll: true });
  }

  function valuesAfterReset(current: FilterValues) {
    if (!sortField || !current[sortField.key]?.length) return scopedValues;
    return { ...scopedValues, [sortField.key]: current[sortField.key] };
  }

  function resetFilters() {
    const next = valuesAfterReset(values);
    applyFilters(next, {});
    setDrawerValues(next);
    setDrawerRanges({});
    if (!drawer) filterButtonRef.current?.focus({ preventScroll: true });
  }

  function clearQuickRange() {
    if (!quickRangeField) return;
    if (removesAppliedRange) {
      setDrawer(null);
      applyFilters(quickChoices ? withFilterValues(values, quickChoices, []) : values, withoutRange(ranges, quickRangeField.key));
    } else {
      setDrawerRanges(current => withoutRange(current, quickRangeField.key));
      if (quickChoices) setDrawerValues(current => withFilterValues(current, quickChoices, []));
      drawerRef.current?.querySelector("input")?.focus({ preventScroll: true });
    }
  }

  function resetDrawer() {
    if (quickLocation) {
      setDrawerValues(current => Object.fromEntries(Object.entries(current).filter(([key]) => !locationKeys.includes(key))));
      setChoosingRegion(true);
      setLocationDetailKey(undefined);
      setDrawerQueries({});
    } else if (quickChoiceField) {
      toggle(quickChoiceField, quickChoiceField.allOption ?? "Hamısı");
    } else if (mobileListings) {
      setDrawerValues(valuesAfterReset);
      setDrawerRanges({});
    } else resetFilters();
  }

  function showFilterGroup(advanced: boolean) {
    setAdvancedOpen(advanced);
    if (drawerBodyRef.current) drawerBodyRef.current.scrollTop = 0;
  }

  function drawerKeys(event: ReactKeyboardEvent<HTMLElement>) {
    if (event.key === "Escape") {
      event.stopPropagation();
      setDrawer(null);
    }
    if (event.key !== "Tab") return;
    const tabbable = Array.from(drawerRef.current?.querySelectorAll<HTMLElement>("button:not(:disabled), input:not(:disabled)") ?? []);
    const first = tabbable[0];
    const last = tabbable[tabbable.length - 1];
    if (event.shiftKey ? document.activeElement === first : document.activeElement === last) {
      event.preventDefault();
      (event.shiftKey ? last : first)?.focus();
    }
  }

  function toggle(field: FilterField, option: string) {
    setDrawerValues(current => clearIncompatibleChoices(config.fields, toggleFilterValue(current, field, option), field.key));
    if (locationGroup && field.key === "location") {
      locationRegionRef.current?.focus({ preventScroll: true });
      setChoosingRegion(false);
      setLocationDetailKey(undefined);
      setDrawerQueries({});
    }
  }
  /** In the drawer a single choice field keeps its "all" option (Hamısı / Uyğunluq) to clear the choice */
  const drawerChosen = (field: FilterField, option: string) => drawerValues[field.key]?.includes(option) || (!field.multiple && option === (field.allOption ?? "Hamısı") && !drawerValues[field.key]?.length);

  const isChosen = (field: FilterField, option: string) => values[field.key]?.includes(option) || (option === (field.allOption ?? "Hamısı") && !values[field.key]?.length);
  const menuOptions = activeField ? activeOptions.filter(option => choiceLabel(activeField, option).toLocaleLowerCase("az").includes(menuQuery.trim().toLocaleLowerCase("az"))) : [];

  function drawerChoices(field: FilterField, searchLabel = field.label) {
    const query = drawerQueries[field.key] ?? "";
    const normalizedQuery = query.trim().toLocaleLowerCase("az");
    const showAllOption = !field.multiple && (!hasMobileListings || field.key === locationField?.key);
    const options = availableChoices(field, drawerValues).filter(option =>
      (showAllOption || option !== (field.allOption ?? "Hamısı"))
      && (!normalizedQuery || choiceLabel(field, option).toLocaleLowerCase("az").includes(normalizedQuery))
    );
    const canExpand = field.expandable && options.length > 7;
    const isExpanded = expanded[field.key];
    if (!options.length && !normalizedQuery && field.status) return null;
    return <>
      {field.searchable && <label className={`${styles.menuSearch} ${styles.drawerSearch}`}>
        <SearchMark size={16} />
        <input type="search" value={query} placeholder={`${searchLabel} axtar`} aria-label={`${searchLabel} axtar`}
          onChange={event => setDrawerQueries(current => ({ ...current, [field.key]: event.target.value }))} />
      </label>}
      {!options.length && (normalizedQuery || field.dependencies?.some(dependency => dependency.matchRequired)) &&
        <p className={styles.drawerSearchEmpty}>Uyğun seçim tapılmadı.</p>}
      {options.length > 0 && <div className={hasMobileListings ? styles.listingChoices : field.compactChoices || advancedDrawer ? styles.compactChoices : undefined}>
        {options.slice(0, canExpand && !isExpanded ? 7 : undefined).map(option => <label className={styles.checkPill} key={option}>
          <input type="checkbox" name={field.key} checked={drawerChosen(field, option)} onChange={() => toggle(field, option)} />
          <span>{choiceLabel(field, option)}</span>
        </label>)}
      </div>}
      {canExpand && <button type="button" className={styles.more} onClick={() => setExpanded(current => ({ ...current, [field.key]: !current[field.key] }))}>
        <Plus size={19} />{isExpanded ? "Daha az göstər" : "Daha çox göstər"}
      </button>}
    </>;
  }
  function menuKeys(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (!activeField) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const next = menuOptions.length ? (menuActive + (event.key === "ArrowDown" ? 1 : -1) + menuOptions.length) % menuOptions.length : 0;
      setMenuActive(next);
      document.getElementById(`filter-menu-${active}-${next}`)?.scrollIntoView({ block: "nearest" });
    } else if (event.key === "Enter") { event.preventDefault(); if (menuOptions[menuActive]) setValue(activeField, menuOptions[menuActive]); }
  }

  function rangeInputs(field: FilterField) {
    const isPrice = field.type === "price";
    const range = drawerRanges[field.key];
    const error = rangeErrors.get(field.key);
    const errorId = `filter-range-error-${field.key}`;
    const rangeChoices = field.rangeChoicesKey && config.fields.find(choice => choice.key === field.rangeChoicesKey);
    function rangeInput(side: "min" | "max") {
      const minimum = side === "min";
      const label = minimum ? "minimum" : "maksimum";
      const prefix = minimum ? "Min" : "Maks";
      const hint = (minimum ? field.rangeHint?.min : field.rangeHint?.max) ?? (isPrice ? "₼" : field.rangeUnit);
      const value = range?.[side] ?? "";
      const attributes = {
        "aria-label": isPrice ? `${minimum ? "Minimum" : "Maksimum"} qiymət` : `${field.label}: ${label}`,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": error ? errorId : undefined,
        placeholder: hint ? `${prefix} ${hint}` : prefix,
      };
      return <NumericFilterInput {...attributes} format={isPrice ? "price" : field.integerRange ? "integer" : "decimal"}
        currentValue={value} onValueChange={next => setRange(field.key, side, next)} />;
    }
    return <><div className={styles.price}>
      {rangeInput("min")}
      <span aria-hidden="true">—</span>
      {rangeInput("max")}
    </div>{error && <p id={errorId} className={styles.priceError} role="alert">{error}</p>}
      {rangeChoices && <div className={styles.rangeChoices} role="group" aria-label={rangeChoices.label}>{drawerChoices(rangeChoices)}</div>}
    </>;
  }

  function toolbarField(field: FilterField, resultsSort = false) {
    const { key, label, icon } = field;
    const Icon = icon ? icons[icon] : null;
    const selectedValue = values[key]?.[0];
    const isListingSort = key === sortField?.key;
    const sortLabel = isListingSort && selectedValue ? choiceLabel(field, selectedValue) : undefined;
    const isRange = field.type === "price" || field.type === "range";
    const applied = isRange
      ? Boolean(ranges[key]?.min || ranges[key]?.max || (field.rangeChoicesKey && values[field.rangeChoicesKey]?.length))
      : Boolean(values[key]?.length);
    const nativePrice = key === priceField?.key && priceFormParams !== undefined;
    const isLocation = key === locationField?.key;
    const opensDrawer = isRange || isLocation || field.batchChoices;
    const opened = opensDrawer ? drawer === key : active === key;
    const selectedChoiceCount = field.batchChoices ? values[key]?.length ?? 0 : 0;
    const locationSelection = values.location?.length === 1 ? values.location[0] : label;
    const locationDetailCount = locationCount - Number(Boolean(values.location?.length));
    const locationLabel = isLocation && locationCount
      ? locationDetailCount ? `${locationSelection} · ${locationDetailCount}` : locationSelection
      : undefined;
    const hideOnMobile = !resultsSort && (isListingSort || key === scopeField?.key);
    return <div className={`${styles.selectWrap}${hideOnMobile ? ` ${styles.mobileHidden}` : ""}${sortLabel ? ` ${styles.splitSort}` : ""}`} key={key}
      role={sortLabel ? "group" : undefined} aria-label={sortLabel ? "Sıralama" : undefined}>
      <button type="button" ref={resultsSort ? mobileSortButtonRef : node => { buttonRefs.current[key] = node; }}
        className={`${styles.select}${opened ? ` ${styles.selected}` : ""}${(applied || (isLocation && locationCount)) ? ` ${styles.applied}` : ""}`}
        aria-expanded={nativePrice && !opened ? undefined : opened} aria-haspopup={opensDrawer ? "dialog" : undefined} aria-label={isLocation ? `Yerləşmə${locationLabel ? `: ${locationLabel}` : ""}` : undefined}
        aria-controls={opened && opensDrawer ? drawerId : nativePrice ? quickPriceId : opensDrawer ? undefined : `filter-menu-${key}`}
        popoverTarget={nativePrice ? quickPriceId : undefined}
        data-listing-sort-trigger={isListingSort ? resultsSort ? "results" : "desktop" : undefined}
        onClick={event => {
          if (nativePrice && "showPopover" in HTMLElement.prototype) return;
          if (opensDrawer) openDrawer(key);
          else toggleMenu(key, event.currentTarget, event.detail === 0);
        }}>
        {Icon && <Icon size={16} aria-hidden="true" />}
        <span>{sortLabel ?? locationLabel ?? label}</span>
        {selectedChoiceCount > 0 && <b className={styles.choiceCount} aria-label={`${selectedChoiceCount} seçim`}>{selectedChoiceCount}</b>}
        {!sortLabel && <ChevronDown size={19} className={opened ? styles.up : ""} aria-hidden="true" />}
      </button>
      {sortLabel && <button type="button" className={styles.sortClear} aria-label="Sıralamanı sil" title="Sıralamanı sil" onClick={() => {
        const trigger = resultsSort ? mobileSortButtonRef.current : buttonRefs.current[key];
        applyFilters(withFilterValues(values, key, []), ranges);
        if (trigger) restoreSortFocus(trigger, Boolean(onApply));
      }}><X size={15} aria-hidden="true" /></button>}
    </div>;
  }

  function locationPanel(inMainDrawer: boolean) {
    if (!locationField) return null;
    const regions = drawerValues.location ?? [];
    const city = regions.length ? regions.join(", ") : (locationField.allOption ?? locationField.label);
    return <section className={styles.locationSection} key="location">
      {inMainDrawer && <h3>Yerləşmə</h3>}
      <button type="button" ref={locationRegionRef} className={styles.locationRegion} aria-expanded={choosingRegion} data-selected={regions.length > 0 || undefined}
        onClick={() => setChoosingRegion(current => !current)}>
        <MapPin size={18} aria-hidden="true" />
        <span><small>Şəhər və bölgə</small><strong>{city}</strong></span>
        <ChevronDown size={18} aria-hidden="true" />
      </button>
      {choosingRegion ? <div className={styles.locationOptions}>{drawerChoices(locationField, "Şəhər və bölgə")}</div>
        : activeLocationDetail && <>
          <div className={styles.locationTabs} role="group" aria-label="Ünvan detalları">
            {locationDetails.map(field => <button type="button" key={field.key} aria-pressed={field.key === activeLocationDetail.key}
              onClick={() => setLocationDetailKey(field.key)}>
              {field.label}{Boolean(drawerValues[field.key]?.length) && <b>{drawerValues[field.key].length}</b>}
            </button>)}
          </div>
          <div className={styles.locationOptions}>
            {activeLocationDetail.status && (activeLocationDetail.retry
              ? <p role="alert">{activeLocationDetail.status}<button type="button" onClick={activeLocationDetail.retry}>Yenidən cəhd et</button></p>
              : <LoadingSpinner label={activeLocationDetail.status} />)}
            {drawerChoices(activeLocationDetail)}
            {Boolean(drawerValues[activeLocationDetail.key]?.length) && <button type="button" className={styles.locationClear}
              onClick={() => toggle(activeLocationDetail, activeLocationDetail.allOption ?? "Hamısı")}
              aria-label={`${activeLocationDetail.label} seçimini sil`}>Seçimi sil</button>}
          </div>
        </>}
    </section>;
  }

  function drawerField(field: FilterField) {
    if (field.key === locationField?.key) return locationPanel(true);
    const selected = drawerValues[field.key]?.length ?? 0;
    const wide = field.searchable || (field.expandable && availableChoices(field, drawerValues).length > 7);
    return <section className={styles.filterSection} data-wide={wide || undefined} key={field.key}>
      <h3>{field.label} {field.multiple && selected > 0 && <em>({selected})</em>}</h3>
      {field.status && (field.retry
        ? <p role="alert">{field.status}<button type="button" onClick={field.retry}>Yenidən cəhd et</button></p>
        : <LoadingSpinner label={field.status} />)}
      {field.type === "text" ? <label className={styles.menuSearch}>
        <SearchMark size={16} />
        <input aria-label={field.label} type="search" placeholder={`${field.label} üzrə axtar`} autoComplete="off"
          maxLength={80} value={drawerValues[field.key]?.[0] ?? ""} onChange={event => {
            const value = event.currentTarget.value;
            setDrawerValues(current => withFilterValues(current, field.key, value.trim() ? [value] : []));
          }} />
      </label> : field.type === "price" || field.type === "range" ? rangeInputs(field)
        : field.type === "colors" ? <div className={styles.colors}>
          {(field.swatches ?? colors).map(color => <label key={color} aria-label={choiceLabel(field, color)}>
            <input type="checkbox" checked={drawerValues[field.key]?.includes(color) ?? false} onChange={() => toggle(field, color)} />
            <i style={{ backgroundColor: color, boxShadow: "inset 0 0 0 1px #0002" }} />
          </label>)}
        </div> : drawerChoices(field)}
      {field.description && <p className={styles.fieldDescription}>{field.description}</p>}
    </section>;
  }

  const menu = activeField && menuPosition ? createPortal(
    <div ref={menuRef} className={styles.menu} style={{left:menuPosition.left,top:menuPosition.top,width:menuPosition.width,maxHeight:menuPosition.maxHeight}}>
      <div className={styles.menuSearch}><SearchMark size={16}/><input ref={menuSearchRef} value={menuQuery} onChange={event => { setMenuQuery(event.target.value); setMenuActive(0); }} onKeyDown={menuKeys} role="combobox" aria-expanded="true" aria-controls={`filter-menu-${active}`} aria-autocomplete="list" aria-activedescendant={menuOptions[menuActive] ? `filter-menu-${active}-${menuActive}` : undefined} aria-label={`${activeField.label} axtar`} placeholder="Axtar..." autoComplete="off"/>{menuQuery && <button type="button" aria-label="Axtarışı təmizlə" onClick={() => { setMenuQuery(""); setMenuActive(0); menuSearchRef.current?.focus(); }}><X size={14}/></button>}</div>
      <div id={`filter-menu-${active}`} className={styles.menuList} role="listbox" aria-label={activeField.label} aria-multiselectable={activeField.multiple || undefined}>
        {menuOptions.map((option, index) => {
          const label = choiceLabel(activeField, option);
          const chosen = isChosen(activeField, option);
          return <button type="button" role="option" id={`filter-menu-${active}-${index}`} aria-selected={chosen} key={option} title={label}
            className={`${chosen ? styles.optionActive : ""} ${index === menuActive ? styles.optionFocus : ""}`} onPointerMove={() => setMenuActive(index)} onClick={() => setValue(activeField, option)}>{label}</button>;
        })}
        {!menuOptions.length && <p className={styles.menuEmpty}>Uyğun nəticə tapılmadı</p>}
      </div>
    </div>,
    document.body
  ) : null;

  return <>
    <div className={`${styles.wrap}${mobileListings ? ` ${styles.mobileListings}` : ""}`}>
      <div className={styles.toolbar}>
        <button type="button" ref={filterButtonRef} className={styles.filterButton} onClick={() => openDrawer("filters")}
          aria-haspopup="dialog" aria-expanded={drawer === "filters"}
          data-active-filters={activeFilterCount || undefined} aria-label={activeFilterCount ? `Filtr, ${activeFilterCount} aktiv seçim` : undefined}>
          <SlidersHorizontal size={16} aria-hidden="true" />
          Filtr
          {activeFilterCount > 0 && <span className={styles.filterCount} aria-hidden="true">{activeFilterCount}</span>}
        </button>
        <div className={styles.toolbarViewport} data-more-filters={canRight || undefined}>
        <button type="button" disabled={!canLeft} className={`${styles.arrow} ${styles.leftArrow}`} aria-label="Filtrləri sola sürüşdür" onClick={() => scrollRef.current?.scrollBy({left:-320,behavior:"smooth"})}><ChevronLeft size={24}/></button>
          <div className={styles.scroller} ref={scrollRef}>
            <div className={styles.chips}>
              {orderedToolbarFields.map(field => toolbarField(field))}
            </div>
          </div>
          <button type="button" disabled={!canRight} className={`${styles.arrow} ${styles.rightArrow}`} aria-label="Filtrləri sağa sürüşdür" onClick={() => scrollRef.current?.scrollBy({left:320,behavior:"smooth"})}><ChevronRight size={24}/></button>
        </div>
      </div>
      {activeFilterCount > 0 && <div className={styles.appliedBar}>
        <ul className={styles.appliedList} aria-label="Seçilmiş filtrlər">
          {selectedValues.map(({ field, value }) => {
            const label = choiceLabel(field, value);
            const title = field.label === label ? label : `${field.label} · ${label}`;
            return <li key={`${field.key}-${value}`}>
              <button type="button" title={title} className={styles.appliedChip} aria-label={`${title} seçimini sil`} onClick={() => removeValue(field, value)}>
                <span>{field.batchChoices || field.visibleWhen || rangeChoiceFields.has(field.key) ? label : title}</span><X size={14} aria-hidden="true" />
              </button>
            </li>;
          })}
          {selectedRanges.map(({ field, range }) => {
            const title = `${field.label} · ${rangeText(field, range)}`;
            return <li key={field.key}>
              <button type="button" title={title} className={styles.appliedChip} aria-label={`${title} seçimini sil`} onClick={() => removeRange(field.key)}>
                <span>{title}</span><X size={14} aria-hidden="true" />
              </button>
            </li>;
          })}
        </ul>
        <button type="button" className={styles.appliedReset} onClick={resetFilters}>Sıfırla</button>
      </div>}
      {mobileListings && <div className={`${styles.listingResults}${showDesktopCount ? ` ${styles.desktopCount}` : ""}${sortInResults ? ` ${styles.desktopResultsSort}` : ""}`}>
        <p className={styles.resultCount} aria-live="polite">{resultCount.toLocaleString("az-AZ")} elan</p>
        {sortField && toolbarField(sortField, true)}
      </div>}
    </div>
    {menu}
    {priceField && priceFormParams && <QuickPriceFilter
      id={quickPriceId}
      params={priceFormParams}
      applied={ranges[priceField.key]}
      resultCount={resultCount}
      onApply={draft => applyFilters(values, draft.min || draft.max ? { ...ranges, [priceField.key]: draft } : withoutRange(ranges, priceField.key))}
      getPreviewCount={getPreviewCount && ((draft, signal) => getPreviewCount(values, { ...ranges, [priceField.key]: draft }, signal))}
    />}
    {drawer && createPortal(<div className={`${styles.backdrop}${compactDrawer ? ` ${styles.priceBackdrop}` : ""}`} onClick={event => { if (event.target === event.currentTarget) setDrawer(null); }}>
      <aside id={drawerId} ref={drawerRef} onKeyDown={drawerKeys} className={`${styles.drawer}${compactDrawer ? ` ${styles.priceDrawer}` : hasMobileListings ? ` ${styles.groupedDrawer}` : ""}${quickChoiceField ? ` ${styles.choiceDrawer}` : ""}`} role="dialog" aria-modal="true" aria-label={drawerTitle}>
        <header className={styles.drawerHeader}><h2>{drawerTitle}</h2><button type="button" ref={drawerCloseRef} aria-label="Bağla" onClick={() => setDrawer(null)}><X size={25}/></button></header>
        <div className={styles.drawerBody} ref={drawerBodyRef}>
          {quickRangeField && rangeInputs(quickRangeField)}
          {quickChoiceField && <div className={styles.quickChoices}>{drawerChoices(quickChoiceField)}</div>}
          {quickLocation && locationPanel(false)}
          {drawer === "filters" && scopeField && <p className={styles.drawerScope}><Folder size={16} aria-hidden="true" />{values[scopeField.key].map(value => choiceLabel(scopeField, value)).join(", ")}</p>}
          {drawer === "filters" && (advancedDrawer ? <>
            {advancedFields.length > 0 && <div className={styles.drawerGroups} role="group" aria-label="Filtr bölmələri">
              <button type="button" aria-pressed={!showingAdvanced} aria-controls={advancedDrawerId}
                onClick={() => showFilterGroup(false)}>Əsas filtrlər</button>
              <button type="button" aria-pressed={showingAdvanced} aria-controls={advancedDrawerId}
                onClick={() => showFilterGroup(true)}>{advancedDrawer.label}
                {advancedCount > 0 && <span className={styles.filterCount} aria-label={`${advancedCount} aktiv seçim`}>{advancedCount}</span>}
              </button>
            </div>}
            {hasHiddenRangeError && <p className={styles.priceError} role="alert">Digər bölmədə minimum və maksimum dəyərləri yoxlayın.</p>}
            <div id={advancedDrawerId} className={styles.drawerFieldGrid}>{(showingAdvanced ? advancedFields : primaryFields).map(drawerField)}</div>
          </> : primaryFields.map(drawerField))}
          {drawer === "filters" && config.booleanGroup && <section className={styles.filterSection}><h3>Biznes filtrləri</h3>{config.booleanGroup.map(key => { const field = config.fields.find(field => field.key === key)!; return <label className={styles.checkPill} key={key}><input type="checkbox" checked={!!drawerValues[key]?.length} onChange={() => toggle({...field,multiple:true},field.label)}/><span>{field.label}</span></label>; })}</section>}

        </div>
        <footer className={styles.drawerFooter}>
          {quickRangeField ? rangeResetLabel && <button type="button" className={styles.reset} onClick={clearQuickRange}>{rangeResetLabel}</button>
            : <button type="button" className={styles.reset} onClick={resetDrawer} disabled={quickChoiceField ? !drawerValues[quickChoiceField.key]?.length : undefined}>{quickLocation || quickChoiceField ? "Təmizlə" : "Sıfırla"}</button>}
          <button type="button" className={styles.results} disabled={hasRangeError} aria-live={hasPreview ? "polite" : undefined} onClick={() => { setDrawer(null); applyFilters(drawerValues, drawerRanges); }}>
            {previewCount !== undefined ? `${previewCount.toLocaleString("az-AZ")} nəticə göstər` : onApply ? "Nəticələri göstər" : `${resultCount} nəticə`}
          </button>
        </footer>
      </aside>
    </div>, document.body)}
  </>;
}
