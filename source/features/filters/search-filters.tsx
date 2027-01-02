"use client";

import { formatCount } from "./format-count";

import { normalizeCatalogText } from "@/features/search/catalog-option-matching";
import { metroLine } from "@/features/search/place-search";
import { wheelMeasurements } from "@/features/search/wheel-measurements";
import { SearchMark } from "@/components/search-mark";
import { LoadingSpinner } from "@/components/loading-spinner";
import { startTransition, useEffect, useId, useOptimistic, useRef, useState, type ReactNode, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, SlidersHorizontal, X, ArrowDownWideNarrow, Percent, Truck, Tag, Folder, MapPin, UserRound, Flame } from "lucide-react";
import styles from "./search-filters.module.css";
import { QuickPriceFilter } from "./quick-price-filter";
import { availableChoices, pruneDependentFilters, toggleFilterValue, withFilterValues, type FilterValues } from "./filter-selection";
import { NumericFilterInput } from "./numeric-filter-input";

import { choiceLabel, colors, filterPanel, listingFilterConfig, priceUnit, quickRangeReset,
  rangeText, visibleLocationDetails, withoutRange, type FilterConfig, type FilterField, type FilterRanges } from "./filter-panel";
import { FilterMenu, restoreSortFocus, type OpenFilterMenu } from "./filter-menu";
import { useFilterCounts, type GetPreviewCount } from "./use-filter-counts";

export { listingFilterConfig, type FilterConfig, type FilterField, type FilterRanges } from "./filter-panel";

const icons = { sort: ArrowDownWideNarrow, credit: Percent, delivery: Truck, discount: Tag, category: Folder, location: MapPin, author: UserRound, popularity: Flame };

/**
 * initialValues / initialRanges: the selection to start from (e.g. read from the URL).
 * onApply: called with the selection when an option of a toolbar menu is picked, and when the drawer is applied or reset.
 */
export function SearchFilterBar({ renderResults, resultCount = 0, config = listingFilterConfig, showDesktopCount = false, showResultCount = true, initialValues, initialRanges, onApply, getPreviewCount, priceFormParams }: {
  renderResults?: (sort: ReactNode) => ReactNode;
  resultCount?: number;
  showDesktopCount?: boolean;
  showResultCount?: boolean;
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
  const [menu, setMenu] = useState<OpenFilterMenu | null>(null);
  const activeField = config.fields.find(field => field.key === menu?.key);
  // Next can restore this exact tree on Back. Only the in-flight navigation
  // may override its URL selection, otherwise a reset would change history.
  const [local, setLocal] = useState(() => ({
    values: initialValues ?? config.defaults ?? {}, ranges: initialRanges ?? {},
  }));
  const [{ values, ranges }, setPending] = useOptimistic(onApply ? {
    values: initialValues ?? config.defaults ?? {}, ranges: initialRanges ?? {},
  } : local);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  // The drawer edits a copy of the applied filters: the toolbar changes only when the drawer is applied, closing it drops the copy
  const [drawerValues, setDrawerValues] = useState<FilterValues>({});
  const [drawerRanges, setDrawerRanges] = useState<FilterRanges>({});
  const [notice, setNotice] = useState("");
  const [previousDraft, setPreviousDraft] = useState<{ values: FilterValues; ranges: FilterRanges } | null>(null);
  function snapshot() {
    setPreviousDraft({ values: drawerValues, ranges: drawerRanges });
    setNotice("");
  }
  function undoLast() {
    if (!previousDraft) return;
    setDrawerValues(previousDraft.values);
    setDrawerRanges(previousDraft.ranges);
    setPreviousDraft(null);
    setNotice("");
  }
  function setRange(key: string, side: "min" | "max", value: string) {
    snapshot();
    setDrawerRanges(current => ({ ...current, [key]: { min: current[key]?.min ?? "", max: current[key]?.max ?? "", [side]: value } }));
  }
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const filterButtonRef = useRef<HTMLButtonElement>(null);
  const mobileSortButtonRef = useRef<HTMLButtonElement>(null);
  const buttonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const drawerCloseRef = useRef<HTMLButtonElement>(null);
  const locationRegionRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLElement>(null);
  const drawerBodyRef = useRef<HTMLDivElement>(null);
  const [drawerQueries, setDrawerQueries] = useState<Record<string, string>>({});
  const mobileListings = config.mobileListings;
  const sortInResults = mobileListings?.sortInResults;
  const advancedDrawer = config.advancedDrawer;
  const locationGroup = config.locationGroup;
  const locationField = locationGroup && config.fields.find(field => field.key === "location");
  const quickLocation = Boolean(locationGroup && drawer === "location");
  const locationKeys = locationGroup ? ["location", ...locationGroup.details] : [];
  const locationCount = locationKeys.filter(key => values[key]?.length).length;
  const hasMobileListings = Boolean(mobileListings);
  const quickRangeField = config.fields.find(field => field.key === drawer && (field.type === "price" || field.type === "range"));
  const quickChoiceField = config.fields.find(field => field.key === drawer && field.batchChoices);
  const compactDrawer = Boolean(quickRangeField || quickChoiceField);
  const drawerTitle = quickRangeField?.label ?? quickChoiceField?.label ?? (quickLocation ? "Yerləşmə" : "Filtrlər");
  const drawerId = quickRangeField ? "filter-range-dialog" : quickChoiceField ? "filter-choice-dialog"
    : quickLocation ? "filter-location-dialog" : undefined;
  const applied = { values, ranges };
  const draft = { values: drawerValues, ranges: drawerRanges };
  const { quickChoices, removesAppliedRange, rangeResetLabel } = quickRangeReset(quickRangeField, applied, draft);
  const {
    sortField, priceField, orderedToolbarFields, rangeChoiceFields, scopeField, scopedValues,
    selectedValues, selectedRanges, activeFilterCount, rangeErrors, hasRangeError,
    advancedFields, primaryFields, advancedCount, showingAdvanced, hasHiddenRangeError,
  } = filterPanel(config, applied, draft, advancedOpen);
  const { locationDetails, activeLocationDetail } = visibleLocationDetails(config, drawerValues, locationDetailKey);
  const showSeller = quickChoiceField?.key === "seller" || (drawer === "filters" &&
    (showingAdvanced ? advancedFields : primaryFields).some(field => field.key === "seller"));
  const { previewCount, hasPreview, sellerCounts, resetPreview } =
    useFilterCounts(getPreviewCount, drawer, drawerValues, drawerRanges, showSeller, hasRangeError);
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

  function openDrawer(next: string) {
    setPreviousDraft(null);
    setNotice("");
    setExpanded({});
    setDrawerValues(values);
    setDrawerRanges(ranges);
    setDrawerQueries({});
    setChoosingRegion(next === "location" && !values.location?.length);
    setLocationDetailKey(undefined);
    setAdvancedOpen(false);
    resetPreview();
    setDrawer(next);
    setMenu(null);
  }

  function applyFilters(nextValues: FilterValues, nextRanges: FilterRanges) {
    setMenu(null);
    const next = { values: nextValues, ranges: nextRanges };
    if (!onApply) return setLocal(next);
    startTransition(() => {
      setPending(next);
      onApply(nextValues, nextRanges);
    });
  }

  function setValue(field: FilterField, value: string) {
    const next = toggleFilterValue(values, field, value);
    applyFilters(...pruneDependentFilters(config.fields, next, ranges, field.key));
    const trigger = menu?.trigger;
    if (trigger && field.key === sortField?.key) restoreSortFocus(trigger, Boolean(onApply));
    else trigger?.focus({ preventScroll: true });
  }

  function removeValue(field: FilterField, value: string) {
    const next = withFilterValues(values, field.key, (values[field.key] ?? []).filter(item => item !== value));
    applyFilters(...pruneDependentFilters(config.fields, next, ranges, field.key));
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
    setDrawerQueries({});
    setExpanded({});
    if (quickLocation) {
      setDrawerValues(current => Object.fromEntries(Object.entries(current).filter(([key]) => !locationKeys.includes(key))));
      setChoosingRegion(true);
      setLocationDetailKey(undefined);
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
    const tabbable = Array.from(drawerRef.current?.querySelectorAll<HTMLElement>("summary, button:not(:disabled), input:not(:disabled)") ?? [])
      .filter(element => element.getClientRects().length > 0);
    const first = tabbable[0];
    const last = tabbable[tabbable.length - 1];
    if (event.shiftKey ? document.activeElement === first : document.activeElement === last) {
      event.preventDefault();
      (event.shiftKey ? last : first)?.focus();
    }
  }

  function toggle(field: FilterField, option: string) {
    snapshot();
    const updated = toggleFilterValue(drawerValues, field, option);
    const [nextValues, nextRanges] = pruneDependentFilters(config.fields, updated, drawerRanges, field.key);
    const cleared = config.fields.filter(child => child.key !== field.key && (
      drawerValues[child.key]?.some(value => !nextValues[child.key]?.includes(value)) ||
      (drawerRanges[child.key] && !nextRanges[child.key])
    ));
    if (cleared.length) setNotice("Təmizlənən filtrlər — " + cleared.map(child => child.label).join(", "));
    setDrawerValues(nextValues);
    setDrawerRanges(nextRanges);
    if (locationGroup && field.key === "location") {
      locationRegionRef.current?.focus({ preventScroll: true });
      setChoosingRegion(false);
      setLocationDetailKey(undefined);
      setDrawerQueries({});
    }
  }
  /** In the drawer a single choice field keeps its "all" option (Hamısı / Uyğunluq) to clear the choice */
  const drawerChosen = (field: FilterField, option: string) => drawerValues[field.key]?.includes(option) || (!field.multiple && option === (field.allOption ?? "Hamısı") && !drawerValues[field.key]?.length);

  function choiceNote(field: FilterField, option: string) {
    if (field.key === "metro" && option !== "Hamısı") return metroLine(option);
    if (field.key === "seller" && sellerCounts) {
      const count = sellerCounts[option];
      if (count !== undefined) return formatCount(count) + " elan";
    }
    if (field.label === "Marka" && drawerChosen(field, option)) {
      const model = config.fields.find(child => child.label === "Model" && child.dependencies?.some(parent => parent.key === field.key));
      if (model && drawerValues[model.key]?.length) {
        const [after] = pruneDependentFilters(config.fields, toggleFilterValue(drawerValues, field, option), drawerRanges, field.key);
        const removed = drawerValues[model.key].length - (after[model.key]?.length ?? 0);
        if (removed) return "Silinsə, " + removed + " model də silinəcək";
      }
    }
    for (const dependency of field.dependencies ?? []) {
      const parent = config.fields.find(candidate => candidate.key === dependency.key);
      if (parent && /^(Marka|Rayon|Rayonlar)$/.test(parent.label) && dependency.choices[option]?.length) {
        return dependency.choices[option].map(value => choiceLabel(parent, value)).join(", ");
      }
    }
    return "";
  }

  function drawerChoices(field: FilterField, searchLabel = field.label) {
    const query = drawerQueries[field.key] ?? "";
    const normalizedQuery = normalizeCatalogText(query);
    const showAllOption = !field.multiple && (!hasMobileListings || field.key === locationField?.key);
    const options = availableChoices(field, drawerValues).filter(option =>
      (showAllOption || option !== (field.allOption ?? "Hamısı"))
      && (!normalizedQuery || drawerChosen(field, option) || normalizeCatalogText(choiceLabel(field, option)).includes(normalizedQuery))
    );
    if (field.searchable) options.sort((a,b) => Number(drawerChosen(field,b)) - Number(drawerChosen(field,a)) || choiceNote(field,a).localeCompare(choiceNote(field,b), "az"));
    const canExpand = field.expandable && options.length > 7;
    const displayed = canExpand && !expanded[field.key]
      ? options.filter((option, index) => index < 7 || drawerChosen(field, option)) : options;
    const isExpanded = expanded[field.key];
    if (!options.length && !normalizedQuery && field.status) return null;
    return <>
      {field.key === "atire_size" && <label className={styles.menuSearch}>
        <input aria-label="Şin ölçüsü" placeholder="205/55 R16" autoComplete="off" onChange={event => {
          const size = wheelMeasurements(event.target.value).sizes.find(option => option.tyre);
          if (!size?.tyre) return;
          const { width, profile } = size.tyre;
          snapshot();
          setDrawerValues(current => ({ ...current, atire_size: [size.value], atire_width: [width],
            atire_profile: [profile], arim_diameter: [size.diameter] }));
          setNotice("Şin ölçüsü — " + size.label);
        }} />
      </label>}
      {field.searchable && <label className={`${styles.menuSearch} ${styles.drawerSearch}`}>
        <SearchMark size={16} />
        <input type="search" value={query} placeholder={`${searchLabel} axtar`} aria-label={`${searchLabel} axtar`}
          onChange={event => setDrawerQueries(current => ({ ...current, [field.key]: event.target.value }))} />
      </label>}
      {!options.length && (normalizedQuery || field.dependencies?.some(dependency => dependency.matchRequired)) &&
        <p className={styles.drawerSearchEmpty}>Uyğun seçim tapılmadı.</p>}
      {options.length > 0 && <div className={hasMobileListings ? styles.listingChoices : field.compactChoices || advancedDrawer ? styles.compactChoices : undefined}>
        {displayed.map(option => <label className={styles.checkPill} key={option}>
          <input type="checkbox" name={field.key} value={option} checked={drawerChosen(field, option)} onChange={() => toggle(field, option)} />
          <span>{choiceLabel(field, option)}<small className={styles.optionNote}>{choiceNote(field, option)}</small></span>
        </label>)}
      </div>}
      {canExpand && (isExpanded || displayed.length < options.length) && <button type="button" className={styles.more}
        aria-expanded={Boolean(isExpanded)} onClick={() => setExpanded(current => ({ ...current, [field.key]: !current[field.key] }))}>
        {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}{isExpanded ? "Daha az göstər" : "Daha çox göstər"}
      </button>}
    </>;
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
      const example = field.rangeUnit === "m²" ? (minimum ? "40 m²" : "120 m²") : field.rangeUnit === "sot" ? (minimum ? "3 sot" : "12 sot") : undefined;
      const hint = (minimum ? field.rangeHint?.min : field.rangeHint?.max) ?? (isPrice ? priceUnit(drawerValues) : example ?? field.rangeUnit);
      const value = range?.[side] ?? "";
      const attributes = {
        "aria-label": isPrice ? `${minimum ? "Minimum" : "Maksimum"} ${field.label.toLowerCase()}` : `${field.label}: ${label}`,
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
    const opened = opensDrawer ? drawer === key : menu?.key === key;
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
          else setMenu(menu?.key === key ? null : { key, trigger: event.currentTarget, fromKeyboard: event.detail === 0 });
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
    const choiceCount = availableChoices(field, drawerValues).filter(option => option !== (field.allOption ?? "Hamısı")).length;
    const wide = field.searchable || (field.expandable && choiceCount > 7);
    if (hasMobileListings && field.searchable && choiceCount > 5 && !field.status) {
      const labels = (drawerValues[field.key] ?? []).map(value => choiceLabel(field, value));
      return <details className={styles.choicePicker} key={field.key}>
        <summary>
          <span>{field.label}</span>
          <span className={styles.pickerValue} data-selected={selected > 0 || undefined}>
            {labels.length ? labels.join(" və ya ") : "Seç"}
          </span>
          {selected > 1 && <b className={styles.choiceCount}>{selected}</b>}
          <ChevronDown size={18} aria-hidden="true" />
        </summary>
        {drawerChoices(field)}
      </details>;
    }
    return <section className={styles.filterSection} data-wide={wide || undefined} key={field.key}>
      <h3>{field.label} {field.multiple && selected > 0 && <em>({selected})</em>}</h3>
      {field.status && (field.retry
        ? <p role="alert">{field.status}<button type="button" onClick={field.retry}>Yenidən cəhd et</button></p>
        : <LoadingSpinner label={field.status} />)}
      {field.type === "text" ? <label className={styles.menuSearch}>
        <SearchMark size={16} />
        <input aria-label={field.label} type="search" placeholder={`${field.label} üzrə axtar`} autoComplete="off"
          list={field.suggestions && advancedDrawerId + field.key}
          maxLength={80} value={drawerValues[field.key]?.[0] ?? ""} onChange={event => {
            const value = event.currentTarget.value;
            setDrawerValues(current => withFilterValues(current, field.key, value.trim() ? [value] : []));
          }} />
        {field.suggestions && <datalist id={advancedDrawerId + field.key}>
          {field.suggestions.map(value => <option key={value} value={value} />)}
        </datalist>}
      </label> : field.type === "price" || field.type === "range" ? rangeInputs(field)
        : field.type === "colors" ? <div className={styles.colors}>
          {(field.swatches ?? colors).map(color => <label key={color} aria-label={choiceLabel(field, color)}>
            <input type="checkbox" checked={drawerValues[field.key]?.includes(color) ?? false} onChange={() => toggle(field, color)} />
            <i style={{ backgroundColor: color, boxShadow: "inset 0 0 0 1px #0003" }} />
            {drawerValues[field.key]?.includes(color) && <span className={styles.colorName}>✓ {choiceLabel(field, color)}</span>}
          </label>)}
        </div> : drawerChoices(field)}
      {field.description && <p className={styles.fieldDescription}>{field.description}</p>}
    </section>;
  }

  return <>
    <div className={`${styles.wrap}${mobileListings ? ` ${styles.mobileListings}` : ""}`}>
      <div className={styles.toolbar}>
        <button type="button" ref={filterButtonRef} className={styles.filterButton} onClick={() => openDrawer("filters")}
          aria-haspopup="dialog" aria-expanded={drawer === "filters"}
          data-active-filters={activeFilterCount || undefined} aria-label={activeFilterCount ? `Filtr, ${activeFilterCount} aktiv filtr qrupu` : undefined}>
          <SlidersHorizontal size={16} aria-hidden="true" />
          Filtr
          {activeFilterCount > 0 && <span className={styles.filterCount} aria-hidden="true">{activeFilterCount}</span>}
        </button>
        <div className={styles.toolbarViewport} data-more-filters={canRight || undefined}>
        <button type="button" disabled={!canLeft} className={`${styles.arrow} ${styles.leftArrow}`} aria-label="Filtrləri sola sürüşdür" onClick={() => scrollRef.current?.scrollBy({left:-320,behavior:"smooth"})}><ChevronLeft size={24}/></button>
          <div className={styles.scroller} ref={scrollRef} onKeyDown={event => {
            if (!["ArrowLeft", "ArrowRight"].includes(event.key) || !(event.target instanceof HTMLButtonElement)) return;
            const buttons = [...event.currentTarget.querySelectorAll<HTMLButtonElement>("button:not(:disabled)")];
            const target = buttons[buttons.indexOf(event.target) + (event.key === "ArrowLeft" ? -1 : 1)];
            if (target) { event.preventDefault(); target.focus(); target.scrollIntoView({ block: "nearest", inline: "nearest" }); }
          }}>
            <div className={styles.chips}>
              {orderedToolbarFields.map(field => renderResults && field === sortField ? null : toolbarField(field))}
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
            const title = `${field.label} · ${rangeText(field, range, values)}`;
            return <li key={field.key}>
              <button type="button" title={title} className={styles.appliedChip} aria-label={`${title} seçimini sil`} onClick={() => removeRange(field.key)}>
                <span>{title}</span><X size={14} aria-hidden="true" />
              </button>
            </li>;
          })}
        </ul>
        <button type="button" className={styles.appliedReset} onClick={resetFilters}>Filtrləri sıfırla ({activeFilterCount})</button>
      </div>}
      {mobileListings && !renderResults && <div className={`${styles.listingResults}${showDesktopCount ? ` ${styles.desktopCount}` : ""}${sortInResults ? ` ${styles.desktopResultsSort}` : ""}`}>
        <p className={styles.resultCount} aria-live="polite">{showResultCount && `${formatCount(resultCount)} elan`}</p>
        {sortField && toolbarField(sortField, true)}
      </div>}
    </div>
    {renderResults?.(sortField && <div className={styles.resultSort}>{toolbarField(sortField, true)}</div>)}
    {menu && activeField && <FilterMenu key={menu.key} menu={menu} activeField={activeField}
      values={values} setActive={setMenu} setValue={setValue} hasMobileListings={hasMobileListings} />}
    {priceField && priceFormParams && <QuickPriceFilter
      id={quickPriceId}
      label={priceField.label}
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
                {advancedCount > 0 && <span className={styles.filterCount} aria-label={`${advancedCount} aktiv filtr qrupu`}>{advancedCount}</span>}
              </button>
            </div>}
            {hasHiddenRangeError && <p className={styles.priceError} role="alert">Digər bölmədə minimum və maksimum dəyərləri yoxlayın.</p>}
            <div id={advancedDrawerId} className={styles.drawerFieldGrid}>{(showingAdvanced ? advancedFields : primaryFields).map(drawerField)}</div>
          </> : primaryFields.map(drawerField))}
          {drawer === "filters" && config.booleanGroup && <section className={styles.filterSection}><h3>Biznes filtrləri</h3>{config.booleanGroup.map(key => { const field = config.fields.find(field => field.key === key)!; return <label className={styles.checkPill} key={key}><input type="checkbox" checked={!!drawerValues[key]?.length} onChange={() => toggle({...field,multiple:true},field.label)}/><span>{field.label}</span></label>; })}</section>}

        </div>
        {(notice || (previewCount === 0 && previousDraft)) && <div className={styles.status} role="status">
          {notice}
          {previewCount === 0 && previousDraft && <button type="button" onClick={undoLast}>Son seçimi geri al</button>}
        </div>}
        <footer className={styles.drawerFooter}>
          {quickRangeField ? <button type="button" className={styles.reset} disabled={!rangeResetLabel} onClick={clearQuickRange}>{rangeResetLabel ?? "Təmizlə"}</button>
            : <button type="button" className={styles.reset} onClick={resetDrawer} disabled={quickChoiceField ? !drawerValues[quickChoiceField.key]?.length : undefined}>{quickLocation || quickChoiceField ? "Təmizlə" : "Filtrləri sıfırla"}</button>}
          <button type="button" className={styles.results} aria-live={hasPreview ? "polite" : undefined} onClick={() => {
            if (hasRangeError) {
              const first = rangeErrors.keys().next().value;
              showFilterGroup(advancedFields.some(field => field.key === first));
              requestAnimationFrame(() => drawerRef.current?.querySelector<HTMLInputElement>('input[aria-invalid="true"]')?.focus());
              return;
            }
            setDrawer(null);
            applyFilters(drawerValues, drawerRanges);
          }}>
            {hasRangeError ? "Xətanı düzəlt" : previewCount !== undefined ? `${formatCount(previewCount)} nəticə göstər` : onApply ? "Nəticələri göstər" : `${resultCount} nəticə`}
          </button>
        </footer>
      </aside>
    </div>, document.body)}
  </>;
}
