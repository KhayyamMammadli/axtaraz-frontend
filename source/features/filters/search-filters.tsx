"use client";

import { LoadingSpinner } from "@/components/loading-spinner";
import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, ChevronLeft, ChevronRight, Filter, Plus, Search, SlidersHorizontal, X, ArrowDownWideNarrow, Percent, Truck, Tag, Folder, UserRound, Flame } from "lucide-react";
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
export type FilterField = { status?: string; retry?: () => void; key: string; label: string; options: string[]; icon?: "sort" | "credit" | "delivery" | "discount" | "category" | "author" | "popularity"; allOption?: string; multiple?: boolean; type?: "colors" | "price" | "range"; expandable?: boolean; toolbar?: boolean; swatches?: string[]; rangeHint?: { min?: string; max?: string } };
export type FilterConfig = { fields: FilterField[]; defaults?: Record<string, string[]>; booleanGroup?: string[]; drawerFields?: FilterField[]; showSelected?: boolean };
export type FilterRanges = Record<string, { min: string; max: string }>;
const icons = { sort: ArrowDownWideNarrow, credit: Percent, delivery: Truck, discount: Tag, category: Folder, author: UserRound, popularity: Flame };
export const listingFilterConfig: FilterConfig = {
  defaults: { sort: ["Ən çox satılanlar"] },
  fields: Object.entries(listingOptions).map<FilterField>(([key, options]) => ({key, options, label: ({sort:"Çeşidlə",category:"Kateqoriya",color:"Rəng",age:"Yaş qrupu",material:"Əsas material",operation:"Əməliyyat rejimi",battery:"Batareyanın xüsusiyyəti"} as Record<string,string>)[key], multiple:key !== "sort", expandable:key === "category", type:key === "color" ? "colors" : undefined})).concat([{key:"price",label:"Qiymət",options:[],multiple:false,expandable:false,type:"price",toolbar:false}] as FilterField[])
};
/**
 * initialValues / initialRanges: the selection to start from (e.g. read from the URL).
 * onApply: called with the selection when an option of a toolbar menu is picked, and when the drawer is applied or reset.
 */
export function SearchFilterBar({ resultCount = 0, config = listingFilterConfig, variant, initialValues, initialRanges, onApply }: { resultCount?: number; config?: FilterConfig; variant?: "directory"; initialValues?: Record<string, string[]>; initialRanges?: FilterRanges; onApply?: (values: Record<string, string[]>, ranges: FilterRanges) => void }) {
  const directory = variant === "directory";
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
  const buttonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const menuRef = useRef<HTMLDivElement>(null);
  const menuSearchRef = useRef<HTMLInputElement>(null);
  const [menuQuery, setMenuQuery] = useState("");
  const [menuActive, setMenuActive] = useState(0);
  const options = Object.fromEntries(config.fields.map(field => [field.key,field.options]));
  const labels = Object.fromEntries(config.fields.map(field => [field.key,field.label]));
  const toolbarFields = config.fields.filter(field => field.toolbar !== false);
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
      const idealHeight = Math.min(420, options[active].length * 42 + 18 + 52);
      const below = window.innerHeight - rect.bottom - 8;
      const openBelow = below >= Math.min(idealHeight, 190) || rect.top < idealHeight + 16;
      const maxHeight = Math.max(100, Math.min(idealHeight, openBelow ? below : rect.top - 8));
      const top = openBelow ? rect.bottom + 3 : rect.top - maxHeight - 3;
      const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));
      setMenuPosition({left, top:Math.max(8,top), width, maxHeight});
    };
    updatePosition();
    setMenuQuery("");
    setMenuActive(0);
    requestAnimationFrame(() => menuSearchRef.current?.focus({ preventScroll: true }));
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    const closeOnOutside = (event: PointerEvent) => {
      const target = event.target as Node;
      if (menuRef.current?.contains(target) || buttonRefs.current[active]?.contains(target)) return;
      setActive(null);
    };
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") setActive(null); };
    document.addEventListener("pointerdown", closeOnOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
      document.removeEventListener("pointerdown", closeOnOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [active]);

  function setValue(key: string, value: string) {
    const next = {...values, [key]: value === (config.fields.find(field => field.key === key)?.allOption ?? "Hamısı") ? [] : [value]};
    setValues(next);
    setActive(null);
    onApply?.(next, ranges);
  }

  function toggle(field: FilterField, option: string) {
    setDrawerValues(current => ({...current, [field.key]: field.multiple ? (current[field.key]?.includes(option) ? current[field.key].filter(value => value !== option) : [...(current[field.key] ?? []),option]) : option === (field.allOption ?? "Hamısı") ? [] : [option]}));
  }
  /** In the drawer a single choice field keeps its "all" option (Hamısı / Uyğunluq) to clear the choice */
  const drawerChosen = (field: FilterField, option: string) => drawerValues[field.key]?.includes(option) || (!field.multiple && option === (field.allOption ?? "Hamısı") && !drawerValues[field.key]?.length);

  const allOptionOf = (key: string) => config.fields.find(field => field.key === key)?.allOption ?? "Hamısı";
  const isChosen = (key: string, option: string) => values[key]?.includes(option) || (option === allOptionOf(key) && !values[key]?.length);
  const menuOptions = active ? options[active].filter(option => option.toLocaleLowerCase("az").includes(menuQuery.trim().toLocaleLowerCase("az"))) : [];
  function menuKeys(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (!active) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const next = menuOptions.length ? (menuActive + (event.key === "ArrowDown" ? 1 : -1) + menuOptions.length) % menuOptions.length : 0;
      setMenuActive(next);
      document.getElementById(`filter-menu-${active}-${next}`)?.scrollIntoView({ block: "nearest" });
    } else if (event.key === "Enter") { event.preventDefault(); if (menuOptions[menuActive]) setValue(active, menuOptions[menuActive]); }
  }

  const menu = active && menuPosition ? createPortal(
    <div ref={menuRef} className={`${styles.menu}${directory ? ` ${styles.directoryMenu}` : ""}`} style={{left:menuPosition.left,top:menuPosition.top,width:menuPosition.width,maxHeight:menuPosition.maxHeight}}>
      <div className={styles.menuSearch}><Search size={16}/><input ref={menuSearchRef} value={menuQuery} onChange={event => { setMenuQuery(event.target.value); setMenuActive(0); }} onKeyDown={menuKeys} role="combobox" aria-expanded="true" aria-controls={`filter-menu-${active}`} aria-autocomplete="list" aria-activedescendant={menuOptions[menuActive] ? `filter-menu-${active}-${menuActive}` : undefined} aria-label={`${labels[active]} axtar`} placeholder="Axtar..." autoComplete="off"/>{menuQuery && <button type="button" aria-label="Axtarışı təmizlə" onClick={() => { setMenuQuery(""); setMenuActive(0); menuSearchRef.current?.focus(); }}><X size={14}/></button>}</div>
      <div id={`filter-menu-${active}`} className={styles.menuList} role="listbox" aria-label={labels[active]}>
        {menuOptions.map((option, index) => <button type="button" role="option" id={`filter-menu-${active}-${index}`} aria-selected={isChosen(active, option)} key={option} title={option}
          className={`${isChosen(active, option) ? styles.optionActive : ""} ${index === menuActive ? styles.optionFocus : ""}`} onPointerMove={() => setMenuActive(index)} onClick={() => setValue(active,option)}>{option}</button>)}
        {!menuOptions.length && <p className={styles.menuEmpty}>Uyğun nəticə tapılmadı</p>}
      </div>
    </div>,
    document.body
  ) : null;

  return <>
    <div className={`${styles.wrap}${directory ? ` ${styles.directory}` : ""}`}>
      <button type="button" className={styles.filterButton} onClick={openDrawer}>
        {directory ? <SlidersHorizontal size={16} aria-hidden="true" /> : <Filter size={19} aria-hidden="true" />}
        {directory ? "Filtr" : "Filter"}
      </button>
      <div className={styles.toolbarViewport}>
        <button type="button" disabled={!canLeft} className={`${styles.arrow} ${styles.leftArrow}`} aria-label="Filterləri sola sürüşdür" onClick={() => scrollRef.current?.scrollBy({left:-320,behavior:"smooth"})}><ChevronLeft size={24}/></button>
        <div className={styles.scroller} ref={scrollRef}>
          <div className={styles.chips}>
            {toolbarFields.map(({ key, label, icon }) => {
              const Icon = icon ? icons[icon] : null;
              const chosen = values[key] ?? [];
              const defaults = config.defaults?.[key] ?? [];
              const applied = directory && chosen.some(value => !defaults.includes(value));
              const showValue = config.showSelected !== false && chosen.length > 0 && !chosen.includes(label) && !(key === "sort" && config.booleanGroup);
              const valueLabel = showValue ? chosen.join(", ") : "";
              return (
                <div className={styles.selectWrap} key={key}>
                  <button type="button" ref={(node) => {buttonRefs.current[key]=node;}}
                    className={`${styles.select}${active === key ? ` ${styles.selected}` : ""}${applied ? ` ${styles.applied}` : ""}`}
                    title={directory && valueLabel ? `${label}: ${valueLabel}` : undefined}
                    aria-expanded={active===key} aria-controls={`filter-menu-${key}`}
                    onClick={() => setActive(active===key?null:key)}>
                    {Icon && <Icon size={20} className={icon === "discount" ? styles.discountIcon : undefined} aria-hidden="true" />}
                    <span>{label}{valueLabel && <>: <b>{valueLabel}</b></>}</span>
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
    {menu}
    {drawerOpen && <div className={styles.backdrop} onMouseDown={(event) => {if(event.target===event.currentTarget)setDrawerOpen(false);}}>
      <aside className={`${styles.drawer}${directory ? ` ${styles.directoryDrawer}` : ""}`} role="dialog" aria-modal="true" aria-label={directory ? "Filtrlər" : "Filter et"}>
        <header className={styles.drawerHeader}><h2>{directory ? "Filtrlər" : "Filter et"}</h2><button type="button" aria-label="Bağla" onClick={() => setDrawerOpen(false)}><X size={25}/></button></header>
        <div className={styles.drawerBody}>
          {(config.drawerFields ?? config.fields).filter(field => !config.booleanGroup?.includes(field.key)).map(field => <section className={styles.filterSection} key={field.key}>
            <h3>{field.label} {field.multiple && <em>({drawerValues[field.key]?.length ?? 0})</em>}</h3>{field.status && (field.retry ? <p role="alert">{field.status}<button type="button" onClick={field.retry}>Yenidən cəhd et</button></p> : <LoadingSpinner label={field.status}/>)}
            {field.type === "price" ? <div className={styles.price}><input aria-label="Minimum qiymət" placeholder="Min" inputMode="numeric" value={price.min} onChange={event => setRange("price","min",event.target.value)}/><span>—</span><input aria-label="Maksimum qiymət" placeholder="Maks" inputMode="numeric" value={price.max} onChange={event => setRange("price","max",event.target.value)}/></div> : field.type === "range" ? <div className={styles.price}><input aria-label={`${field.label}: minimum`} placeholder={field.rangeHint?.min ? `Min ${field.rangeHint.min}` : "Min"} inputMode="decimal" value={drawerRanges[field.key]?.min ?? ""} onChange={event => setRange(field.key,"min",event.target.value)}/><span>—</span><input aria-label={`${field.label}: maksimum`} placeholder={field.rangeHint?.max ? `Maks ${field.rangeHint.max}` : "Maks"} inputMode="decimal" value={drawerRanges[field.key]?.max ?? ""} onChange={event => setRange(field.key,"max",event.target.value)}/></div> : field.type === "colors" ? <div className={styles.colors}>{(field.swatches ?? colors).map((color,i) => <label key={color} aria-label={field.swatches ? color : field.options[i+1] ?? color}><input type="checkbox" checked={drawerValues[field.key]?.includes(color) ?? false} onChange={() => toggle(field,color)}/><i style={{backgroundColor:color,boxShadow:"inset 0 0 0 1px #0002"}}/></label>)}</div> : <>{field.options.filter(option => !field.multiple || option !== (field.allOption ?? "Hamısı")).slice(0,field.expandable && !expanded[field.key] ? 7 : undefined).map(option => <label className={styles.checkPill} key={option}><input type={field.multiple ? "checkbox" : "radio"} name={field.key} checked={drawerChosen(field, option)} onChange={() => toggle(field,option)}/><span>{option}</span></label>)}{field.expandable && field.options.length > 8 && <button type="button" className={styles.more} onClick={() => setExpanded(current => ({...current,[field.key]:!current[field.key]}))}><Plus size={19}/>{expanded[field.key] ? "Daha az göstər" : "Daha çox göstər"}</button>}</>}
          </section>)}
          {config.booleanGroup && <section className={styles.filterSection}><h3>Biznes filtrləri</h3>{config.booleanGroup.map(key => { const field = config.fields.find(field => field.key === key)!; return <label className={styles.checkPill} key={key}><input type="checkbox" checked={!!drawerValues[key]?.length} onChange={() => toggle({...field,multiple:true},field.label)}/><span>{field.label}</span></label>; })}</section>}

        </div>
        <footer className={styles.drawerFooter}><button type="button" className={styles.reset} onClick={()=>{const defaults = config.defaults ?? {};setValues(defaults);setRanges({});setDrawerValues(defaults);setDrawerRanges({});onApply?.(defaults,{});}}>Sıfırla</button><button type="button" className={styles.results} onClick={()=>{setValues(drawerValues);setRanges(drawerRanges);setDrawerOpen(false);onApply?.(drawerValues,drawerRanges);}}>{onApply ? "Nəticələri göstər" : `${resultCount} nəticə`}</button></footer>
      </aside>
    </div>}
  </>;
}
