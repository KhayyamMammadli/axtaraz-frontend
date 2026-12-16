import { useState, useEffect, useRef, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { SearchMark } from "@/components/search-mark";
import { choiceLabel, type FilterField } from "./filter-panel";
import { availableChoices, type FilterValues } from "./filter-selection";
import styles from "./search-filters.module.css";

export function restoreSortFocus(trigger: HTMLButtonElement, afterNavigation: boolean) {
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

export type OpenFilterMenu = { key: string; trigger: HTMLButtonElement; fromKeyboard: boolean };

export function FilterMenu({ menu, activeField, values, setValue, setActive, hasMobileListings }: {
  menu: OpenFilterMenu;
  activeField: FilterField;
  values: FilterValues;
  setValue: (field: FilterField, value: string) => void;
  setActive: (menu: null) => void;
  hasMobileListings: boolean;
}) {
  const { key: active, trigger, fromKeyboard } = menu;
  const [menuPosition, setMenuPosition] = useState<{ left: number; top: number; width: number; maxHeight: number } | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuSearchRef = useRef<HTMLInputElement>(null);
  const [menuQuery, setMenuQuery] = useState("");
  const [menuActive, setMenuActive] = useState(0);
  const activeOptions = availableChoices(activeField, values);
  const activeOptionCount = activeOptions.length;
  const menuRendered = !!menuPosition;
  useEffect(() => {
    if (!active || !menuRendered) return;
    if (hasMobileListings && !fromKeyboard && window.matchMedia("(pointer: coarse)").matches) {
      const menu = menuRef.current;
      (menu?.querySelector<HTMLButtonElement>("[aria-selected=true]") ?? menu?.querySelector<HTMLButtonElement>("[role=option]"))?.focus({ preventScroll: true });
    } else menuSearchRef.current?.focus({ preventScroll: true });
  }, [active, hasMobileListings, menuRendered, fromKeyboard]);
  useEffect(() => {
    const updatePosition = () => {
      const rect = trigger.getBoundingClientRect();
      if (!rect?.width) { setActive(null); return; }
      const width = Math.min(Math.max(rect.width, 230), window.innerWidth - 16);
      const idealHeight = Math.min(420, activeOptionCount * 42 + 18 + 52);
      const below = window.innerHeight - rect.bottom - 8;
      const openBelow = below >= Math.min(idealHeight, 190) || rect.top < idealHeight + 16;
      const maxHeight = Math.max(100, Math.min(idealHeight, openBelow ? below : rect.top - 8));
      const top = openBelow ? rect.bottom + 3 : rect.top - maxHeight - 3;
      const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));
      setMenuPosition({ left, top: Math.max(8, top), width, maxHeight });
    };
    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    const closeOnOutside = (event: PointerEvent) => {
      const target = event.target as Node;
      if (menuRef.current?.contains(target) || trigger.contains(target)) return;
      setActive(null);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setActive(null);
      trigger.focus({ preventScroll: true });
    };
    document.addEventListener("pointerdown", closeOnOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
      document.removeEventListener("pointerdown", closeOnOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [trigger, activeOptionCount, setActive]);

  const selected = values[active] ?? [];
  const isChosen = (option: string) => selected.includes(option)
    || (option === (activeField.allOption ?? "Hamısı") && !selected.length);
  const normalizedQuery = menuQuery.trim().toLocaleLowerCase("az");
  const menuOptions = activeOptions.filter(option => choiceLabel(activeField, option).toLocaleLowerCase("az").includes(normalizedQuery));
  const listId = `filter-menu-${active}`;

  function search(query: string) {
    setMenuQuery(query);
    setMenuActive(0);
  }

  function menuKeys(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const next = menuOptions.length ? (menuActive + (event.key === "ArrowDown" ? 1 : -1) + menuOptions.length) % menuOptions.length : 0;
      setMenuActive(next);
      document.getElementById(`${listId}-${next}`)?.scrollIntoView({ block: "nearest" });
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (menuOptions[menuActive]) setValue(activeField, menuOptions[menuActive]);
    }
  }

  return menuPosition ? createPortal(
    <div ref={menuRef} className={styles.menu} style={menuPosition}>
      <div className={styles.menuSearch}>
        <SearchMark size={16} />
        <input ref={menuSearchRef} value={menuQuery} onChange={event => search(event.target.value)} onKeyDown={menuKeys}
          role="combobox" aria-expanded="true" aria-controls={listId} aria-autocomplete="list"
          aria-activedescendant={menuOptions[menuActive] ? `${listId}-${menuActive}` : undefined}
          aria-label={`${activeField.label} axtar`} placeholder="Axtar..." autoComplete="off" />
        {menuQuery && <button type="button" aria-label="Axtarışı təmizlə" onClick={() => {
          search("");
          menuSearchRef.current?.focus();
        }}><X size={14} /></button>}
      </div>
      <div id={listId} className={styles.menuList} role="listbox"
        aria-label={activeField.label} aria-multiselectable={activeField.multiple || undefined}>
        {menuOptions.map((option, index) => {
          const label = choiceLabel(activeField, option);
          const chosen = isChosen(option);
          return <button type="button" role="option" id={`${listId}-${index}`} aria-selected={chosen} key={option} title={label}
            className={`${chosen ? styles.optionActive : ""} ${index === menuActive ? styles.optionFocus : ""}`} onPointerMove={() => setMenuActive(index)} onClick={() => setValue(activeField, option)}>{label}</button>;
        })}
        {!menuOptions.length && <p className={styles.menuEmpty}>Uyğun nəticə tapılmadı</p>}
      </div>
    </div>,
    document.body
  ) : null;
}
