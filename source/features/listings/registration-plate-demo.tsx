"use client";

import { SearchMark } from "@/components/search-mark";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Plus, X } from "lucide-react";
import { NumericFilterInput } from "@/features/filters/numeric-filter-input";
import { priceRangeError } from "@/features/search/price-range";
import { PlatePreview } from "./plate-preview";
import { PlateLayoutControl, PlateViewer } from "./plate-viewer";
import { PlateNumberFields } from "./plate-number-fields";
import { ListingCard } from "./listing-card";
import { plateMatches, plateNumberText, type PlateLayout, type PlateNumber } from "./registration-plates";
import styles from "./registration-plate-demo.module.css";

type PlateListing = {
  id: string;
  plate: PlateNumber;
  layout: PlateLayout;
  city: string;
  price: number;
};
type FilterFields = PlateNumber & { minimum: string; maximum: string };

const emptyFilters: FilterFields = { region: "", series: "", serial: "", minimum: "", maximum: "" };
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
const previewNumber: PlateNumber = { region: "00", series: "AA", serial: "000" };

const priceFormatter = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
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

function PlateCard({ listing }: { listing: PlateListing }) {
  return (
    <ListingCard
      listing={{
        id: listing.id,
        slug: listing.id,
        title: plateNumberText(listing.plate),
        price: `${priceText(listing.price)} ₼`,
        location: listing.city,
        age: "",
        image: "",
        registrationPlate: listing.plate,
      }}
      preview={{ plateLayout: listing.layout }}
    />
  );
}

function PlateComposer({ open, onCreate }: { open: boolean; onCreate: (listing: PlateListing) => void }) {
  const [plate, setPlate] = useState<PlateNumber>(demoListings[0].plate);
  const [layout, setLayout] = useState<PlateLayout>("long");
  const [city, setCity] = useState("Bakı");
  const [price, setPrice] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => { if (open) heading.current?.focus(); }, [open]);

  function createListing(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onCreate({ id: crypto.randomUUID(), plate, layout, city: city.trim(), price: Number(price) });
    setPrice("");
  }

  const previewPlate = { region: plate.region || "··", series: plate.series || "··", serial: plate.serial || "···" };

  return (
    <section className={styles.composer} id="elan-yarat" aria-labelledby="plate-composer-heading" hidden={!open}>
      <h2 id="plate-composer-heading" ref={heading} tabIndex={-1}>Nömrə elanı yarat</h2>
      <form className={styles.composerForm} onSubmit={createListing}>
        <div className={styles.composerFields}>
          <PlateNumberFields plate={plate} onChange={setPlate} />
          <div className={styles.twoFields}>
            <label>Qiymət, ₼
              <input required type="number" min="0" step="0.01" inputMode="decimal" placeholder="Məbləğ" value={price} onChange={event => setPrice(event.target.value)} />
            </label>
            <label>Elanın şəhəri
              <input required pattern={".*\\S.*"} maxLength={42} value={city} onChange={event => setCity(event.target.value)} />
            </label>
          </div>
          <button className={styles.primary} type="submit"><Plus size={17} aria-hidden="true" /> Sınaq elanını əlavə et</button>
        </div>
        <div className={styles.composerPreview}>
          <PlatePreview plate={previewPlate} layout={layout} />
          <PlateLayoutControl layout={layout} onChange={setLayout} />
        </div>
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
  const [composerOpen, setComposerOpen] = useState(false);
  const resultHeading = useRef<HTMLHeadingElement>(null);

  const visibleListings = listings.filter(listing =>
    plateMatches(listing.plate, filters)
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
    const error = priceRangeError({ min: draft.minimum, max: draft.maximum });
    if (error) {
      setFilterError(error);
      return;
    }
    setFilterError("");
    setFilters(draft);
  }

  function addListing(listing: PlateListing) {
    setListings(current => [listing, ...current]);
    resetFilters();
    setComposerOpen(false);
    setNotice(`${plateNumberText(listing.plate)} nömrəsi sınaq elanlarına əlavə edildi.`);
    resultHeading.current?.focus();
  }

  const activeFieldLabels: Record<keyof FilterFields, string> = {
    region: "Region", series: "Hərflər", serial: "Rəqəmlər", minimum: "Min. qiymət", maximum: "Maks. qiymət",
  };
  const activeFields = (Object.keys(filters) as (keyof FilterFields)[]).filter(key => filters[key]);

  return (
    <div className={`page-shell-wide ${styles.shell}`}>
      <header className={styles.heading}>
        <div>
          <h1>Qeydiyyat nişanları</h1>
          <p>Sınaq elanları səhifə yenilənəndə sıfırlanır.</p>
        </div>
        <button className={styles.primary} type="button" aria-expanded={composerOpen} aria-controls="elan-yarat"
          onClick={() => setComposerOpen(open => !open)}>
          {composerOpen ? <X size={17} aria-hidden="true" /> : <Plus size={17} aria-hidden="true" />}
          {composerOpen ? "Bağla" : "Elan yarat"}
        </button>
      </header>
      <div className={styles.tools}>
        <section className={styles.viewer} aria-labelledby="plate-viewer-heading">
          <h2 id="plate-viewer-heading">Nömrə önizləməsi</h2>
          <PlateViewer plate={previewNumber} compact />
        </section>
        <section className={styles.filters} aria-labelledby="plate-filter-heading">
          <h2 id="plate-filter-heading">Nömrə axtarışı</h2>
          <form aria-label="Nömrə filtrləri" onSubmit={applyFilters}>
            <PlateNumberFields plate={draft} search hintId="plate-pattern-hint" onChange={plate => setDraft({ ...draft, ...plate })} />
            <p className={styles.hint} id="plate-pattern-hint">Nömrəni tam yapışdırın və ya hissələrini yazın. «7??» sonluğu 7 ilə başlayanları tapır.</p>
            <div className={styles.filterFooter}>
              <div className={styles.twoFields}>
                <label>Min. qiymət, ₼<NumericFilterInput format="price" currentValue={draft.minimum}
                  onValueChange={minimum => setDraft(current => ({ ...current, minimum }))} /></label>
                <label>Maks. qiymət, ₼<NumericFilterInput format="price" currentValue={draft.maximum}
                  onValueChange={maximum => setDraft(current => ({ ...current, maximum }))} /></label>
              </div>
              <button type="submit" className={styles.primary}><SearchMark size={17} /> Axtar</button>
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

        </section>
      </div>
      <PlateComposer open={composerOpen} onCreate={addListing} />
      <section className={`search-results ${styles.results}`} aria-labelledby="plate-results-heading">
        <div className={styles.resultsHeading}>
          <h2 id="plate-results-heading" ref={resultHeading} tabIndex={-1}>Sınaq elanları</h2>
          <span aria-live="polite">{visibleListings.length} elan</span>
        </div>
        <p className={styles.notice} role="status">{notice}</p>
        {visibleListings.length > 0 ? <div className="listing-grid">
          {visibleListings.map(listing => <PlateCard key={listing.id} listing={listing} />)}
        </div> : <p className={styles.empty}>Bu seçimlərə uyğun sınaq elanı yoxdur.</p>}
      </section>
    </div>
  );
}
