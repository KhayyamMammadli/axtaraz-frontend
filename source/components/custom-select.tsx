"use client";
import { normalizeCatalogText } from "@/features/search/catalog-option-matching";

import { SearchMark } from "@/components/search-mark";
import { useEffect, useId, useRef, useState, type ReactNode, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, X } from "lucide-react";
import { LoadingSpinner } from "./loading-spinner";
import styles from "./custom-select.module.css";

const shortListLimit = 6;

type Option = { value: string; label: string; icon?: ReactNode; alwaysVisible?: boolean };
type Props = {
  summary?: string;
  followUp?: {
    after: string[];
    title: string;
    options: Option[];
    value: string;
    onChange: (value: string) => void;
  };
  id?: string; name?: string; label: string; value: string; onChange: (value: string) => void; options: Option[]; required?: boolean; placeholder?: string; disabled?: boolean; autoOpen?: boolean; loading?: boolean; compactFilter?: boolean; showEmptyOption?: boolean; clearLabel?: string };

export function CustomSelect({ summary, followUp, id, name, label, value, onChange, options, required, placeholder = "Seçin", disabled = false, autoOpen = false, loading = false, compactFilter = false, showEmptyOption = false, clearLabel }: Props) {
  const generatedId = useId();
  const controlId = id || generatedId;
  const listId = `${controlId}-options`;
  const trigger = useRef<HTMLButtonElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const autoOpened = useRef(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [invalid, setInvalid] = useState(false);
  const [position, setPosition] = useState({ flip: false, offset: 0, left: 0, width: 0, height: 320 });
  const [nextStep, setNextStep] = useState(false);
  const next = nextStep && open ? followUp : undefined;
  const menuValue = next?.value ?? value;
  const searchable = !next && options.filter(option => option.value && !option.alwaysVisible).length > shortListLimit;
  const choices: Option[] = next?.options ?? (clearLabel && value ? [{ value: "", label: clearLabel }, ...options] : options);
  const words = normalizeCatalogText(query).split(" ");
  const visible = !searchable || !query ? choices : choices.filter(option => {
    const label = normalizeCatalogText(option.label);
    return option.alwaysVisible || words.every(word => label.includes(word));
  });
  const selected = options.find(option => option.value === value);
  function close(restoreFocus = false) { setOpen(false); if (restoreFocus) trigger.current?.focus({ preventScroll: true }); }
  function choose(option: Option) {
    setInvalid(false);
    if (next) next.onChange(option.value);
    else {
      onChange(option.value);
      if (followUp?.after.includes(option.value)) {
        setNextStep(true);
        setActive(Math.max(0, followUp.options.findIndex(item => item.value === followUp.value)));
        return;
      }
    }
    close(true);
  }
  function show() { setNextStep(false); setQuery(""); setActive(Math.max(0, choices.findIndex(option => option.value === menuValue))); setOpen(true); }
  useEffect(() => {
    if (!autoOpen || disabled || autoOpened.current) return;
    autoOpened.current = true;
    setOpen(true);
  }, [autoOpen, disabled]);
  useEffect(() => {
    if (!open) return;
    const update = () => {
      const bounds = trigger.current?.getBoundingClientRect();
      if (!bounds) return;
      const below = window.innerHeight - bounds.bottom - 16;
      const above = bounds.top - 16;
      const flip = below < 240 && above > below;
      const height = Math.max(100, Math.min(320, flip ? above : below));
      const width = Math.min(Math.max(bounds.width, 250), window.innerWidth - 24);
      setPosition({ flip, offset: flip ? window.innerHeight - bounds.top + 8 : bounds.bottom + 8, left: Math.max(12, Math.min(bounds.left, window.innerWidth - width - 12)), width, height });
    };
    update();
    if (!searchable) list.current?.focus({ preventScroll: true });
    else if (!compactFilter || !window.matchMedia("(pointer: coarse)").matches) search.current?.focus({ preventScroll: true });
    const outside = (event: PointerEvent) => { if (!popup.current?.contains(event.target as Node) && !trigger.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", outside);
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => { document.removeEventListener("pointerdown", outside); window.removeEventListener("resize", update); window.removeEventListener("scroll", update, true); };
  }, [compactFilter, open, searchable, nextStep]);
  useEffect(() => { if (open) document.getElementById(`${listId}-${active}`)?.scrollIntoView({ block: "nearest" }); }, [active, open, listId]);
  function keys(event: KeyboardEvent) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") { event.preventDefault(); setActive(current => visible.length ? (current + (event.key === "ArrowDown" ? 1 : -1) + visible.length) % visible.length : 0); }
    else if (event.key === "Enter" || (!searchable && event.key === " ")) { event.preventDefault(); if (visible[active]) choose(visible[active]); }
    else if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); close(true); }
    else if (event.key === "Tab") { event.preventDefault(); close(true); }
  }
  return <div className={styles.wrap} data-select-empty={!value && !loading && !showEmptyOption} data-compact-filter={compactFilter || undefined}>
    <button disabled={disabled} id={controlId} ref={trigger} type="button" className={`${styles.trigger} ${open ? styles.open : ""} ${invalid ? styles.invalid : ""}`} aria-label={label} aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? listId : undefined} aria-invalid={invalid || undefined} onClick={() => open ? close() : show()} onKeyDown={event => { if (["ArrowDown", "ArrowUp"].includes(event.key)) { event.preventDefault(); show(); } }}>{loading ? <LoadingSpinner size="inline" label={`${label} yüklənir`}/> : <>{selected?.icon && <span className={styles.art}>{selected.icon}</span>}<span className={selected ? styles.value : styles.placeholder}>{summary || selected?.label || placeholder}</span><ChevronDown size={17}/></>}</button>
    <select disabled={disabled} name={name} required={required} value={value} tabIndex={-1} aria-hidden="true" onChange={event => { onChange(event.target.value); setInvalid(false); }} onInvalid={event => { event.preventDefault(); setInvalid(true); if (event.currentTarget.form?.querySelector(":invalid") === event.currentTarget) { trigger.current?.scrollIntoView({ block: "center" }); show(); } }} style={{ position: "absolute", width: 1, height: 1, minHeight: 0, padding: 0, margin: 0, border: 0, opacity: 0, pointerEvents: "none", clipPath: "inset(50%)" }}>{!options.some(o => o.value === "") && <option value=""/>}{options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select>
    {open && createPortal(<div ref={popup} className={styles.popup} data-compact-filter={compactFilter || undefined} style={{ [position.flip ? "bottom" : "top"]: position.offset, left: position.left, width: position.width, maxHeight: position.height }}>
      {searchable && <div className={styles.search}><SearchMark size={17}/><input ref={search} value={query} onChange={event => { setQuery(event.target.value); setActive(0); }} onKeyDown={keys} role="combobox" aria-expanded="true" aria-controls={listId} aria-autocomplete="list" aria-activedescendant={visible[active] ? `${listId}-${active}` : undefined} aria-label={`${label} axtar`} placeholder="Axtar..." autoComplete="off"/>{query && <button type="button" aria-label="Axtarışı təmizlə" onClick={() => { setQuery(""); setActive(0); search.current?.focus(); }}><X size={14}/></button>}</div>}
      {next && <div className={styles.menuTitle}>{next.title}</div>}
      <div ref={list} id={listId} className={styles.list} role="listbox" aria-label={next?.title ?? label}
        tabIndex={searchable ? undefined : -1}
        aria-activedescendant={!searchable && visible[active] ? `${listId}-${active}` : undefined}
        onKeyDown={searchable ? undefined : keys}>
        {visible.map((option, index) => <div key={option.value} id={`${listId}-${index}`} role="option" aria-selected={option.value === menuValue} className={`${styles.option} ${index === active ? styles.active : ""} ${option.value === menuValue ? styles.selected : ""}`} onPointerMove={() => setActive(index)} onPointerDown={event => { if (event.pointerType === "mouse") event.preventDefault(); }} onClick={() => choose(option)}>{option.icon && <span className={styles.art}>{option.icon}</span>}<span>{option.label}</span>{option.value === menuValue && <Check size={17}/>}</div>)}{!visible.length && <p className={styles.empty}>Uyğun nəticə tapılmadı</p>}</div>
      {searchable && <div className={styles.footer}>{visible.length} seçim</div>}
    </div>, document.body)}
  </div>;
}
