"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { ArrowUpRight, MapPin, Plus, RectangleHorizontal, Rows2, Search, X } from "lucide-react";
import styles from "./registration-plate-demo.module.css";

type PlateNumber = { region: string; series: string; serial: string };
type PlateLayout = "long" | "short";
type PlateListing = {
  id: string;
  plate: PlateNumber;
  layout: PlateLayout;
  city: string;
  price: number;
};
type FilterFields = PlateNumber & { minimum: string; maximum: string };

const emptyFilters: FilterFields = { region: "", series: "", serial: "", minimum: "", maximum: "" };
const layoutLabels: Record<PlateLayout, string> = { long: "Bir sıralı", short: "İki sıralı" };
const patternLabels = ["Eyni rəqəmlər", "Güzgü", "Ardıcıl rəqəmlər", "Eyni hərflər"] as const;
type Pattern = typeof patternLabels[number];

const demoListings: PlateListing[] = [
  { id: "example-1", plate: { region: "77", series: "LP", serial: "727" }, layout: "long", city: "Bakı", price: 3200 },
  { id: "example-2", plate: { region: "10", series: "RM", serial: "888" }, layout: "short", city: "Sumqayıt", price: 5600 },
  { id: "example-3", plate: { region: "90", series: "YD", serial: "123" }, layout: "long", city: "Bakı", price: 2350 },
  { id: "example-4", plate: { region: "99", series: "VE", serial: "009" }, layout: "long", city: "Gəncə", price: 1700 },
  { id: "example-5", plate: { region: "50", series: "KK", serial: "482" }, layout: "short", city: "Sumqayıt", price: 1150 },
  { id: "example-6", plate: { region: "77", series: "SK", serial: "705" }, layout: "short", city: "Bakı", price: 1500 },
];

const priceFormatter = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
const plateParts = [
  { key: "region", label: "Region kodu", placeholder: "77", length: 3, validation: "[0-9]{2,3}", rejected: /\D/g, searchRejected: /\D/g },
  { key: "series", label: "Hərflər", placeholder: "LP", length: 2, validation: "[A-Z]{2}", rejected: /[^A-Z]/g, searchRejected: /[^A-Z?]/g },
  { key: "serial", label: "Son 3 rəqəm", placeholder: "7??", length: 3, validation: "[0-9]{3}", rejected: /\D/g, searchRejected: /[^0-9?]/g },
] as const;

function numberText(plate: PlateNumber) {
  return `${plate.region}-${plate.series}-${plate.serial}`;
}

function priceText(price: number) {
  return priceFormatter.formatToParts(price).map(part => {
    if (part.type === "group") return ".";
    if (part.type === "decimal") return ",";
    return part.value;
  }).join("");
}

function platePatterns(plate: PlateNumber): Pattern[] {
  const [first, middle, last] = plate.serial.split("");
  const step = Number(middle) - Number(first);
  const tags: Pattern[] = [];
  if (first === middle && middle === last) tags.push("Eyni rəqəmlər");
  if (first === last && first !== middle) tags.push("Güzgü");
  if (Math.abs(step) === 1 && Number(last) - Number(middle) === step) tags.push("Ardıcıl rəqəmlər");
  if (plate.series[0] === plate.series[1]) tags.push("Eyni hərflər");
  return tags;
}

function patternMatches(value: string, pattern: string) {
  return [...pattern].every((character, index) => index < value.length && (character === "?" || character === value[index]));
}

function parsePastedNumber(text: string, search: boolean): PlateNumber | null {
  const compact = text.toUpperCase().trim().replace(/^AZ(?=[\s\d–—-])/, "").replace(/[\s–—-]/g, "");
  const match = compact.match(search ? /^(\d{2,3})([A-Z?]{1,2})([0-9?]{0,3})$/ : /^(\d{2,3})([A-Z]{2})(\d{3})$/);
  return match ? { region: match[1], series: match[2], serial: match[3] } : null;
}

function PlateNumberFields({ plate, onChange, search = false, hintId }: {
  plate: PlateNumber;
  onChange: (plate: PlateNumber) => void;
  search?: boolean;
  hintId?: string;
}) {
  const id = useId();
  const inputs = useRef<Partial<Record<keyof PlateNumber, HTMLInputElement | null>>>({});

  return (
    <div className={styles.numberFields}>
      {plateParts.map(part => {
        const { key, label, placeholder, validation, length } = part;
        const inputId = `${id}-${key}`;
        const rejected = search ? part.searchRejected : part.rejected;
        return (
          <div key={key} className={styles.numberField}>
            <label htmlFor={inputId}>{label}</label>
            <div className={styles.numberControl}>
              <input
                id={inputId}
                ref={input => { inputs.current[key] = input; }}
                required={!search}
                pattern={search ? undefined : validation}
                inputMode={key === "region" || (!search && key === "serial") ? "numeric" : "text"}
                autoCapitalize={key === "series" ? "characters" : "none"}
                spellCheck={false}
                maxLength={length}
                placeholder={search ? placeholder : undefined}
                aria-describedby={hintId}
                value={plate[key]}
                onChange={event => onChange({ ...plate, [key]: event.target.value.toUpperCase().replace(rejected, "") })}
                onPaste={event => {
                  const pasted = parsePastedNumber(event.clipboardData.getData("text"), search);
                  if (!pasted) return;
                  event.preventDefault();
                  onChange(pasted);
                }}
              />
              {plate[key] && <button type="button" aria-label={`${label} sahəsini təmizlə`} onClick={() => {
                onChange({ ...plate, [key]: "" });
                inputs.current[key]?.focus();
              }}><X size={14} aria-hidden="true" /></button>}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function PlatePreview({ plate, layout }: { plate: PlateNumber; layout: PlateLayout }) {
  return (
    <div className={styles.platePreview} data-plate-layout={layout} role="img" aria-label={`${layoutLabels[layout]} nömrə görünüşü: ${numberText(plate)}`}>
      <div className={styles.plateFace} aria-hidden="true">
        <span className={styles.country}>
          <span className={styles.flag} />
          <span>AZ</span>
        </span>
        <span className={styles.region}>{plate.region}</span>
        <span className={styles.series}>{plate.series}</span>
        <span className={styles.serial}>{plate.serial}</span>
      </div>
    </div>
  );
}

function PlateCard({ listing }: { listing: PlateListing }) {
  const [previewLayout, setPreviewLayout] = useState(listing.layout);
  const patterns = platePatterns(listing.plate);
  const displayedNumber = numberText(listing.plate);
  const nextLayout = previewLayout === "long" ? "short" : "long";
  const LayoutIcon = nextLayout === "short" ? Rows2 : RectangleHorizontal;

  return (
    <article className={styles.listingCard} data-demo-plate={displayedNumber}>
      <div className={styles.cardVisual}><PlatePreview plate={listing.plate} layout={previewLayout} /></div>
      <div className={styles.cardInfo}>
        <h3>{displayedNumber}</h3>
        <strong className={styles.price}>{priceText(listing.price)} ₼</strong>
        <p className={styles.cardMetadata}><MapPin size={13} aria-hidden="true" />{listing.city}</p>
        <p className={styles.advertisedLayout}>Elan formatı <span>{layoutLabels[listing.layout]}</span></p>
        {patterns.length > 0 && <div className={styles.cardTags}>
          {patterns.map(tag => <span key={tag}>{tag}</span>)}
        </div>}
        <button
          className={styles.cardViewControl}
          type="button"
          aria-label={`${displayedNumber} üçün ${layoutLabels[nextLayout].toLocaleLowerCase("az")} görünüş`}
          onClick={() => setPreviewLayout(nextLayout)}
        >
          <LayoutIcon size={15} aria-hidden="true" /> {layoutLabels[nextLayout]} görünüş
        </button>
      </div>
    </article>
  );
}

function PlateComposer({ onCreate }: { onCreate: (listing: PlateListing) => void }) {
  const [plate, setPlate] = useState<PlateNumber>(demoListings[0].plate);
  const [layout, setLayout] = useState<PlateLayout>("long");
  const [city, setCity] = useState("Bakı");
  const [price, setPrice] = useState("");

  function createListing(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onCreate({ id: crypto.randomUUID(), plate, layout, city: city.trim(), price: Number(price) });
    setPrice("");
  }

  const previewPlate = { region: plate.region || "··", series: plate.series || "··", serial: plate.serial || "···" };

  return (
    <section className={styles.composer} id="elan-yarat" aria-labelledby="plate-composer-heading">
      <h2 id="plate-composer-heading">Nömrə elanı yarat</h2>
      <form className={styles.composerForm} onSubmit={createListing}>
        <PlateNumberFields plate={plate} onChange={setPlate} />

        <fieldset className={styles.layoutFieldset}>
          <legend>Lövhənin formatı</legend>
          <div className={styles.layoutChoices}>
            {(Object.entries(layoutLabels) as [PlateLayout, string][]).map(([value, label]) =>
              <label key={value}>
                <input type="radio" name="plate-layout" checked={layout === value} onChange={() => setLayout(value)} />
                <span>{label}</span>
              </label>
            )}
          </div>
        </fieldset>

        <div className={styles.composerPreview}>
          <PlatePreview plate={previewPlate} layout={layout} />
          <span>Qrafik önizləmə</span>
        </div>

        <div className={styles.twoFields}>
          <label>Qiymət, ₼
            <input required type="number" min="0" step="0.01" inputMode="decimal" placeholder="Məbləğ" value={price} onChange={event => setPrice(event.target.value)} />
          </label>
          <label>Elanın şəhəri
            <input required pattern={".*\\S.*"} maxLength={42} value={city} onChange={event => setCity(event.target.value)} />
          </label>
        </div>

        <button className={styles.primary} type="submit"><Plus size={17} aria-hidden="true" /> Sınaq elanını əlavə et</button>
      </form>
    </section>
  );
}

export function RegistrationPlateDemo() {
  const [draft, setDraft] = useState<FilterFields>(emptyFilters);
  const [filters, setFilters] = useState<FilterFields>(emptyFilters);
  const [patterns, setPatterns] = useState<Pattern[]>([]);
  const [listings, setListings] = useState(demoListings);
  const [notice, setNotice] = useState("");
  const [filterError, setFilterError] = useState("");
  const resultHeading = useRef<HTMLHeadingElement>(null);

  const visibleListings = listings.filter(listing =>
    (filters.region.length > 1 ? listing.plate.region === filters.region : patternMatches(listing.plate.region, filters.region))
    && patternMatches(listing.plate.series, filters.series)
    && patternMatches(listing.plate.serial, filters.serial)
    && (!filters.minimum || listing.price >= Number(filters.minimum))
    && (!filters.maximum || listing.price <= Number(filters.maximum))
    && (!patterns.length || patterns.some(pattern => platePatterns(listing.plate).includes(pattern)))
  );

  function resetFilters() {
    setFilters(emptyFilters);
    setDraft(emptyFilters);
    setPatterns([]);
    setFilterError("");
  }

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (draft.maximum && Number(draft.minimum) > Number(draft.maximum)) {
      setFilterError("Minimum qiymət maksimum qiymətdən böyük ola bilməz.");
      return;
    }
    setFilterError("");
    setFilters(draft);
  }

  function addListing(listing: PlateListing) {
    setListings(current => [listing, ...current]);
    resetFilters();
    setNotice(`${numberText(listing.plate)} nömrəsi sınaq elanlarına əlavə edildi.`);
    resultHeading.current?.focus();
  }

  const activeFieldLabels: Record<keyof FilterFields, string> = {
    region: "Region", series: "Hərflər", serial: "Rəqəmlər", minimum: "Min. qiymət", maximum: "Maks. qiymət",
  };
  const activeFields = (Object.keys(filters) as (keyof FilterFields)[]).filter(key => filters[key]);

  return (
    <div className={styles.shell}>
      <header className={styles.heading}>
        <div>
          <span className={styles.demoLabel}>Yerli sınaq</span>
          <h1>Qeydiyyat nişanları</h1>
          <p>Adi avtomobil nişanları. Motosiklet və su nəqliyyatının qeydiyyat formatları ayrıdır.</p>
          <p>Sınaq elanları bu səhifədə qalır və yeniləyəndə sıfırlanır.</p>
        </div>
        <a href="#elan-yarat">Elan yarat <ArrowUpRight size={17} aria-hidden="true" /></a>
      </header>
      <div className={styles.layout}>
        <section className={styles.results} aria-labelledby="plate-results-heading">
          <form className={styles.filters} aria-label="Nömrə filtrləri" onSubmit={applyFilters}>
            <PlateNumberFields plate={draft} search hintId="plate-pattern-hint" onChange={plate => setDraft({ ...draft, ...plate })} />
            <p className={styles.hint} id="plate-pattern-hint">Nömrəni tam yapışdırın və ya hissələrini yazın. «7??» sonluğu 7 ilə başlayanları tapır.</p>
            <div className={styles.filterFooter}>
              <div className={styles.twoFields}>
                <label>Min. qiymət, ₼<input type="number" min="0" step="0.01" inputMode="decimal" value={draft.minimum} onChange={event => setDraft({ ...draft, minimum: event.target.value })} /></label>
                <label>Maks. qiymət, ₼<input type="number" min="0" step="0.01" inputMode="decimal" value={draft.maximum} onChange={event => setDraft({ ...draft, maximum: event.target.value })} /></label>
              </div>
              <button type="submit" className={styles.primary}><Search size={17} aria-hidden="true" /> Axtar</button>
            </div>
            {filterError && <p className={styles.error} role="alert">{filterError}</p>}
          </form>

          <div className={styles.patterns} aria-label="Nömrə kombinasiyaları">
            {patternLabels.map(label => <button key={label} type="button" aria-pressed={patterns.includes(label)} onClick={() =>
              setPatterns(current => current.includes(label) ? current.filter(pattern => pattern !== label) : [...current, label])
            }>{label}</button>)}
          </div>
          {(activeFields.length > 0 || patterns.length > 0) && <div className={styles.activeFilters} aria-label="Tətbiq olunan filtrlər">
            {activeFields.map(key => <button key={key} type="button" aria-label={`${activeFieldLabels[key]} filtrini sil`} onClick={() => {
              setFilters({ ...filters, [key]: "" });
              setDraft({ ...draft, [key]: "" });
            }}>{activeFieldLabels[key]} {filters[key]} <X size={13} aria-hidden="true" /></button>)}
            <button type="button" className={styles.clearFilters} onClick={resetFilters}>Təmizlə</button>
          </div>}

          <div className={styles.resultsHeading}>
            <h2 id="plate-results-heading" ref={resultHeading} tabIndex={-1}>Sınaq elanları</h2>
            <span aria-live="polite">{visibleListings.length} elan</span>
          </div>
          <p className={styles.notice} role="status">{notice}</p>
          {visibleListings.length > 0 ? <div className={styles.listings}>
            {visibleListings.map(listing => <PlateCard key={listing.id} listing={listing} />)}
          </div> : <p className={styles.empty}>Bu seçimlərə uyğun sınaq elanı yoxdur.</p>}
        </section>

        <PlateComposer onCreate={addListing} />
      </div>
    </div>
  );
}
