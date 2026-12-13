"use client";

import { LoadingSpinner } from "@/components/loading-spinner";
import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, ChevronLeft, ChevronRight, Plus, Search, SlidersHorizontal, X, ArrowDownWideNarrow, Percent, Truck, Tag, Folder, UserRound, Flame } from "lucide-react";
import styles from "./search-filters.module.css";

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

/** type "range": a min–max pair like the price (placeholders from rangeHint); swatches: the colors of a "colors" field (its values) */
export type FilterField = { status?: string; retry?: () => void; key: string; label: string; options: string[]; valueLabels?: Record<string, string>; icon?: "sort" | "credit" | "delivery" | "discount" | "category" | "author" | "popularity"; allOption?: string; multiple?: boolean; type?: "colors" | "price" | "range"; expandable?: boolean; toolbar?: boolean; swatches?: string[]; rangeHint?: { min?: string; max?: string } };
export type FilterConfig = { fields: FilterField[]; defaults?: Record<string, string[]>; booleanGroup?: string[]; drawerFields?: FilterField[] };
export type FilterRanges = Record<string, { min: string; max: string }>;
const icons = { sort: ArrowDownWideNarrow, credit: Percent, delivery: Truck, discount: Tag, category: Folder, author: UserRound, popularity: Flame };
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
  return withFilterValues(values, field.key, field.multiple ? [...selected, option] : [option]);
}

function rangeText(field: FilterField, { min, max }: { min: string; max: string }) {
  const format = (value: string) => field.type === "price" ? `${value} ₼` : value;
  if (min && max) return `${format(min)} – ${format(max)}`;
  return min ? `Minimum ${format(min)}` : `Maksimum ${format(max)}`;
}
/**
 * initialValues / initialRanges: the selection to start from (e.g. read from the URL).
 * onApply: called with the selection when an option of a toolbar menu is picked, and when the drawer is applied or reset.
 */
export function SearchFilterBar({ resultCount = 0, config = listingFilterConfig, initialValues, initialRanges, onApply }: { resultCount?: number; config?: FilterConfig; initialValues?: Record<string, string[]>; initialRanges?: FilterRanges; onApply?: (values: Record<string, string[]>, ranges: FilterRanges) => void }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const [values, setValues] = useState<Record<string, string[]>>(initialValues ?? config.defaults ?? {});
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [ranges, setRanges] = useState<FilterRanges>(initialRanges ?? {});
  // The drawer edits a copy of the applied filters: the toolbar changes only when the drawer is applied, closing it drops the copy
  const [drawerValues, setDrawerValues] = useState<Record<string, string[]>>({});
  const [drawerRanges, setDrawerRanges] = useState<FilterRanges>({});
  const openDrawer = () => { setDrawerValues(values); setDrawerRanges(ranges); setDrawerOpen(true); setActive(null); };
  const price = drawerRanges.price ?? { min: "", max: "" };
  const setRange = (key: string, side: "min" | "max", value: string) => setDrawerRanges(current => ({ ...current, [key]: { min: current[key]?.min ?? "", max: current[key]?.max ?? "", [side]: value } }));
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);
  const [menuPosition, setMenuPosition] = useState<{left:number;top:number;width:number;maxHeight:number}|null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const filterButtonRef = useRef<HTMLButtonElement>(null);
  const buttonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const menuRef = useRef<HTMLDivElement>(null);
  const menuSearchRef = useRef<HTMLInputElement>(null);
  const [menuQuery, setMenuQuery] = useState("");
  const [menuActive, setMenuActive] = useState(0);
  const activeField = config.fields.find(field => field.key === active);
  const activeOptionCount = activeField?.options.length ?? 0;
  const toolbarFields = config.fields.filter(field => field.toolbar !== false);
  const selectedValues = config.fields.flatMap(field => (values[field.key] ?? []).map(value => ({ field, value })));
  const selectedRanges = config.fields.flatMap(field => {
    const range = ranges[field.key];
    return range && (range.min || range.max) ? [{ field, range }] : [];
  });
  const activeFilterCount = new Set([...selectedValues, ...selectedRanges].map(({ field }) => field.key)).size;
  const menuRendered = !!menuPosition;
  useEffect(() => {
    if (active && menuRendered) menuSearchRef.current?.focus({ preventScroll: true });
  }, [active, menuRendered]);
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
    if (!drawerOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const close = (event: KeyboardEvent) => { if(event.key === "Escape") setDrawerOpen(false); };
    document.addEventListener("keydown",close);
    return () => { document.body.style.overflow = previous; document.removeEventListener("keydown",close); };
  }, [drawerOpen]);
  useEffect(() => {
    if (!active) { setMenuPosition(null); return; }
    const updatePosition = () => {
      const rect = buttonRefs.current[active]?.getBoundingClientRect();
      if (!rect) return;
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
      if (menuRef.current?.contains(target) || buttonRefs.current[active]?.contains(target)) return;
      setActive(null);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setActive(null);
      buttonRefs.current[active]?.focus({ preventScroll: true });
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

  function toggleMenu(key: string) {
    if (active === key) {
      setActive(null);
      return;
    }
    setMenuPosition(null);
    setMenuQuery("");
    setMenuActive(0);
    setActive(key);
  }

  function applyFilters(nextValues: Record<string, string[]>, nextRanges: FilterRanges) {
    setValues(nextValues);
    setRanges(nextRanges);
    setActive(null);
    onApply?.(nextValues, nextRanges);
  }

  function setValue(field: FilterField, value: string) {
    applyFilters(toggleFilterValue(values, field, value), ranges);
    buttonRefs.current[field.key]?.focus({ preventScroll: true });
  }

  function removeValue(field: FilterField, value: string) {
    const next = withFilterValues(values, field.key, (values[field.key] ?? []).filter(item => item !== value));
    applyFilters(next, ranges);
    (buttonRefs.current[field.key] ?? filterButtonRef.current)?.focus({ preventScroll: true });
  }

  function removeRange(key: string) {
    const next = { ...ranges };
    delete next[key];
    applyFilters(values, next);
    filterButtonRef.current?.focus({ preventScroll: true });
  }

  function resetFilters() {
    applyFilters({}, {});
    setDrawerValues({});
    setDrawerRanges({});
    if (!drawerOpen) filterButtonRef.current?.focus({ preventScroll: true });
  }

  function toggle(field: FilterField, option: string) {
    setDrawerValues(current => toggleFilterValue(current, field, option));
  }
  /** In the drawer a single choice field keeps its "all" option (Hamısı / Uyğunluq) to clear the choice */
  const drawerChosen = (field: FilterField, option: string) => drawerValues[field.key]?.includes(option) || (!field.multiple && option === (field.allOption ?? "Hamısı") && !drawerValues[field.key]?.length);

  const isChosen = (field: FilterField, option: string) => values[field.key]?.includes(option) || (option === (field.allOption ?? "Hamısı") && !values[field.key]?.length);
  const menuOptions = activeField?.options.filter(option => choiceLabel(activeField, option).toLocaleLowerCase("az").includes(menuQuery.trim().toLocaleLowerCase("az"))) ?? [];
  function menuKeys(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (!activeField) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const next = menuOptions.length ? (menuActive + (event.key === "ArrowDown" ? 1 : -1) + menuOptions.length) % menuOptions.length : 0;
      setMenuActive(next);
      document.getElementById(`filter-menu-${active}-${next}`)?.scrollIntoView({ block: "nearest" });
    } else if (event.key === "Enter") { event.preventDefault(); if (menuOptions[menuActive]) setValue(activeField, menuOptions[menuActive]); }
  }

  const menu = activeField && menuPosition ? createPortal(
    <div ref={menuRef} className={styles.menu} style={{left:menuPosition.left,top:menuPosition.top,width:menuPosition.width,maxHeight:menuPosition.maxHeight}}>
      <div className={styles.menuSearch}><Search size={16}/><input ref={menuSearchRef} value={menuQuery} onChange={event => { setMenuQuery(event.target.value); setMenuActive(0); }} onKeyDown={menuKeys} role="combobox" aria-expanded="true" aria-controls={`filter-menu-${active}`} aria-autocomplete="list" aria-activedescendant={menuOptions[menuActive] ? `filter-menu-${active}-${menuActive}` : undefined} aria-label={`${activeField.label} axtar`} placeholder="Axtar..." autoComplete="off"/>{menuQuery && <button type="button" aria-label="Axtarışı təmizlə" onClick={() => { setMenuQuery(""); setMenuActive(0); menuSearchRef.current?.focus(); }}><X size={14}/></button>}</div>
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
    <div className={styles.wrap}>
      <div className={styles.toolbar}>
        <button type="button" ref={filterButtonRef} className={styles.filterButton} onClick={openDrawer}
          data-active-filters={activeFilterCount || undefined} aria-label={activeFilterCount ? `Filtr, ${activeFilterCount} aktiv seçim` : undefined}>
          <SlidersHorizontal size={16} aria-hidden="true" />
          Filtr
          {activeFilterCount > 0 && <span className={styles.filterCount} aria-hidden="true">{activeFilterCount}</span>}
        </button>
        <div className={styles.toolbarViewport}>
          <button type="button" disabled={!canLeft} className={`${styles.arrow} ${styles.leftArrow}`} aria-label="Filterləri sola sürüşdür" onClick={() => scrollRef.current?.scrollBy({left:-320,behavior:"smooth"})}><ChevronLeft size={24}/></button>
          <div className={styles.scroller} ref={scrollRef}>
            <div className={styles.chips}>
              {toolbarFields.map(({ key, label, icon }) => {
                const Icon = icon ? icons[icon] : null;
                const applied = Boolean(values[key]?.length);
                return (
                  <div className={styles.selectWrap} key={key}>
                    <button type="button" ref={(node) => {buttonRefs.current[key]=node;}}
                      className={`${styles.select}${active === key ? ` ${styles.selected}` : ""}${applied ? ` ${styles.applied}` : ""}`}
                      aria-expanded={active===key} aria-controls={`filter-menu-${key}`}
                      onClick={() => toggleMenu(key)}>
                      {Icon && <Icon size={16} aria-hidden="true" />}
                      <span>{label}</span>
                      <ChevronDown size={19} className={active===key?styles.up:""} aria-hidden="true" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
          <button type="button" disabled={!canRight} className={`${styles.arrow} ${styles.rightArrow}`} aria-label="Filterləri sağa sürüşdür" onClick={() => scrollRef.current?.scrollBy({left:320,behavior:"smooth"})}><ChevronRight size={24}/></button>
        </div>
      </div>
      {activeFilterCount > 0 && <div className={styles.appliedBar}>
        <ul className={styles.appliedList} aria-label="Seçilmiş filtrlər">
          {selectedValues.map(({ field, value }) => {
            const label = choiceLabel(field, value);
            const title = field.label === label ? label : `${field.label} · ${label}`;
            return <li key={`${field.key}-${value}`}>
              <button type="button" title={title} className={styles.appliedChip} aria-label={`${title} seçimini sil`} onClick={() => removeValue(field, value)}>
                <span>{title}</span><X size={14} aria-hidden="true" />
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
    </div>
    {menu}
    {drawerOpen && <div className={styles.backdrop} onMouseDown={(event) => {if(event.target===event.currentTarget)setDrawerOpen(false);}}>
      <aside className={styles.drawer} role="dialog" aria-modal="true" aria-label="Filtrlər">
        <header className={styles.drawerHeader}><h2>Filtrlər</h2><button type="button" aria-label="Bağla" onClick={() => setDrawerOpen(false)}><X size={25}/></button></header>
        <div className={styles.drawerBody}>
          {(config.drawerFields ?? config.fields).filter(field => !config.booleanGroup?.includes(field.key)).map(field => <section className={styles.filterSection} key={field.key}>
            <h3>{field.label} {field.multiple && <em>({drawerValues[field.key]?.length ?? 0})</em>}</h3>{field.status && (field.retry ? <p role="alert">{field.status}<button type="button" onClick={field.retry}>Yenidən cəhd et</button></p> : <LoadingSpinner label={field.status}/>)}
            {field.type === "price" ? <div className={styles.price}><input aria-label="Minimum qiymət" placeholder="Min" inputMode="numeric" value={price.min} onChange={event => setRange("price","min",event.target.value)}/><span>—</span><input aria-label="Maksimum qiymət" placeholder="Maks" inputMode="numeric" value={price.max} onChange={event => setRange("price","max",event.target.value)}/></div> : field.type === "range" ? <div className={styles.price}><input aria-label={`${field.label}: minimum`} placeholder={field.rangeHint?.min ? `Min ${field.rangeHint.min}` : "Min"} inputMode="decimal" value={drawerRanges[field.key]?.min ?? ""} onChange={event => setRange(field.key,"min",event.target.value)}/><span>—</span><input aria-label={`${field.label}: maksimum`} placeholder={field.rangeHint?.max ? `Maks ${field.rangeHint.max}` : "Maks"} inputMode="decimal" value={drawerRanges[field.key]?.max ?? ""} onChange={event => setRange(field.key,"max",event.target.value)}/></div> : field.type === "colors" ? <div className={styles.colors}>{(field.swatches ?? colors).map(color => <label key={color} aria-label={choiceLabel(field, color)}><input type="checkbox" checked={drawerValues[field.key]?.includes(color) ?? false} onChange={() => toggle(field,color)}/><i style={{backgroundColor:color,boxShadow:"inset 0 0 0 1px #0002"}}/></label>)}</div> : <>{field.options.filter(option => !field.multiple || option !== (field.allOption ?? "Hamısı")).slice(0,field.expandable && !expanded[field.key] ? 7 : undefined).map(option => <label className={styles.checkPill} key={option}><input type="checkbox" name={field.key} checked={drawerChosen(field, option)} onChange={() => toggle(field,option)}/><span>{choiceLabel(field, option)}</span></label>)}{field.expandable && field.options.length > 8 && <button type="button" className={styles.more} onClick={() => setExpanded(current => ({...current,[field.key]:!current[field.key]}))}><Plus size={19}/>{expanded[field.key] ? "Daha az göstər" : "Daha çox göstər"}</button>}</>}
          </section>)}
          {config.booleanGroup && <section className={styles.filterSection}><h3>Biznes filtrləri</h3>{config.booleanGroup.map(key => { const field = config.fields.find(field => field.key === key)!; return <label className={styles.checkPill} key={key}><input type="checkbox" checked={!!drawerValues[key]?.length} onChange={() => toggle({...field,multiple:true},field.label)}/><span>{field.label}</span></label>; })}</section>}

        </div>
        <footer className={styles.drawerFooter}><button type="button" className={styles.reset} onClick={resetFilters}>Sıfırla</button><button type="button" className={styles.results} onClick={() => { setDrawerOpen(false); applyFilters(drawerValues, drawerRanges); }}>{onApply ? "Nəticələri göstər" : `${resultCount} nəticə`}</button></footer>
      </aside>
    </div>}
  </>;
}
