import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown, Plus, Star, X } from "lucide-react";
import { normalizeCatalogText } from "../search/catalog-option-matching";
import { sectors } from "./business-activity";
import { categoriesById } from "./sector-catalog";
import { activityChoices, areaTitle, sectorOf, selectedChoice, toggleArea, type Area } from "./sector-selection";
import { SectorIcon } from "./sector-icon";
import styles from "./sector.module.css";

const choices = activityChoices.map(area => {
  const sector = sectors[sectorOf(area)];
  const parent = typeof area === "number" ? categoriesById.get(area)?.[1] : undefined;
  const title = areaTitle(area);
  const subtitle = [...new Set([parent ? areaTitle(parent) : "", sector.title])]
    .filter(label => label && label !== title).join(" · ") || sector.catalog;
  const text = normalizeCatalogText([title, subtitle, typeof area === "number" ? categoriesById.get(area)?.[2] : "", sector.catalog, area === "association" ? "Sahibkarlar birliyi" : ""].join(" "));
  return { area, title, subtitle, text };
});

type Props = { value: Area[]; onChange: (next: Area[]) => void; required?: boolean };

export function SectorPicker({ value, onChange, required }: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useId();
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      if (event.target instanceof Node && !container.current?.contains(event.target)) close();
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);
  const words = normalizeCatalogText(query).split(" ");
  const results = query.trim() ? choices.filter(row => words.every(word => row.text.includes(word))) : choices;
  function close() {
    setOpen(false);
    setQuery("");
  }
  function choose(area: Area) {
    onChange(toggleArea(value, area));
    close();
    trigger.current?.focus({ preventScroll: true });
  }
  return <div ref={container} className={styles.picker} onBlur={event => {
    if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) close();
  }} onKeyDown={event => {
    if (event.key === "Escape" && open) {
      event.preventDefault();
      event.stopPropagation();
      close();
      trigger.current?.focus();
    }
  }}>
    <div className={styles.heading}>
      <strong>Fəaliyyət sahələri{required && <em aria-hidden="true"> *</em>}</strong>
      <button type="button" ref={trigger} id={required ? "business-activities" : undefined}
        className={value.length || open ? undefined : styles.empty} aria-expanded={open}
        aria-controls={open ? panel : undefined} onClick={() => open ? close() : setOpen(true)}>
        {!!value.length && !open && <Plus size={15}/>}
        {open ? "Bağla" : value.length ? "Əlavə et" : "Fəaliyyət sahəsi seçin"}
        {(open || !value.length) && <ChevronDown size={16} aria-hidden="true"/>}
      </button>
    </div>
    {!!value.length && <div className={styles.selected}>
      {value.map((area, index) => <div key={area} className={styles.choice}>
        <button type="button" disabled={!index} title={index ? "Əsas sahə et" : "Əsas sahə"}
          aria-label={areaTitle(area) + (index ? " · Əsas sahə et" : " · Əsas sahə")}
          onClick={() => onChange([area, ...value.filter(item => item !== area)])}>
          <SectorIcon area={area} compact/>{areaTitle(area)}<Star size={14} fill={index ? "none" : "currentColor"}/>
        </button>
        {(required || value.length > 1) && <button type="button" aria-label={areaTitle(area) + " sahəsini sil"}
          onClick={() => onChange(value.filter(item => item !== area))}><X size={15}/></button>}
      </div>)}
    </div>}
    {open && <div className={styles.find} id={panel}>
      <input type="search" autoFocus value={query} aria-label="Fəaliyyət sahəsi axtar" placeholder="Fəaliyyət sahəsi axtar"
        onKeyDown={event => {
          if (event.key !== "Enter") return;
          event.preventDefault();
          if (results.length === 1 && selectedChoice(value, results[0].area) === undefined) choose(results[0].area);
        }} onChange={event => setQuery(event.target.value)}/>
      <div className={styles.results} key={query}>
        {results.map(({ area, title, subtitle }) => {
          const selected = selectedChoice(value, area) !== undefined;
          return <button key={area} type="button" aria-pressed={selected}
            disabled={value.length === 1 && selected} onClick={() => choose(area)}>
            <SectorIcon area={area}/>
            <span className={styles.resultText}>{title}{subtitle && subtitle !== title && <small>{subtitle}</small>}</span>
            {selected ? <Check size={18}/> : <Plus size={16}/>}
          </button>;
        })}
        {!results.length && <p className={styles.hint}>Uyğun sahə tapılmadı. Başqa adla axtarın.</p>}
      </div>
    </div>}
    <p className={styles.hint}>{value.length > 1 ? "Ulduza toxunaraq kartda görünən əsas sahəni dəyişin." :
      value.length ? "Əsas sahə biznes kartında görünür." : "Bir neçə sahə seçə bilərsiniz. İlk seçim əsas sahə olacaq."}</p>
  </div>;
}
