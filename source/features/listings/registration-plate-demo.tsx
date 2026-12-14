"use client";

import { useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { NumericFilterInput } from "@/features/filters/numeric-filter-input";
import { priceRangeError } from "@/features/search/price-range";
import { PlateViewer } from "./plate-viewer";
import { PlateSearchControls } from "./registration-plate-search";
import { ListingCard } from "./listing-card";
import { emptyPlateSearch, plateMatches, plateNumberText, type PlateLayout, type PlateNumber, type PlateSearchFilter } from "./registration-plates";
import styles from "./registration-plate-demo.module.css";

type PlateListing = {
  id: string;
  plate: PlateNumber;
  layout: PlateLayout;
  city: string;
  price: number;
};
type FilterFields = PlateSearchFilter & { minimum: string; maximum: string };

const emptyFilters: FilterFields = { ...emptyPlateSearch, minimum: "", maximum: "" };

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

export function RegistrationPlateDemo() {
  const [draft, setDraft] = useState<FilterFields>(emptyFilters);
  const [filters, setFilters] = useState<FilterFields>(emptyFilters);
  const [filterError, setFilterError] = useState("");
  const { region, firstLetter, secondLetter, serial } = draft;

  const visibleListings = demoListings.filter(listing =>
    plateMatches(listing.plate, filters)
    && (!filters.minimum || listing.price >= Number(filters.minimum))
    && (!filters.maximum || listing.price <= Number(filters.maximum))
  );

  function resetFilters() {
    setFilters(emptyFilters);
    setDraft(emptyFilters);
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

  const activeFieldLabels: Record<keyof FilterFields, string> = {
    region: "Region", firstLetter: "Birinci hərf", secondLetter: "İkinci hərf", serial: "Rəqəmlər", minimum: "Min. qiymət", maximum: "Maks. qiymət",
  };
  const activeFields = (Object.keys(filters) as (keyof FilterFields)[]).filter(key => filters[key]);

  return (
    <div className={`page-shell-wide ${styles.shell}`}>
      <header className={styles.heading}>
        <h1>Qeydiyyat nişanları</h1>
      </header>
      <section className={styles.filters} aria-labelledby="plate-filter-heading">
        <h2 id="plate-filter-heading">Nömrə axtarışı</h2>
        <form aria-label="Nömrə filtrləri" onSubmit={applyFilters}>
          <div className={styles.filterFooter}>
            <PlateSearchControls plate={{ region, firstLetter, secondLetter, serial }} onChange={plate => setDraft(current => ({ ...current, ...plate }))}
              onClear={plate => setFilters(current => ({ ...current, ...plate }))} />
            <div className={styles.twoFields}>
              <label>Min. qiymət, ₼<NumericFilterInput format="price" currentValue={draft.minimum}
                onValueChange={minimum => setDraft(current => ({ ...current, minimum }))} /></label>
              <label>Maks. qiymət, ₼<NumericFilterInput format="price" currentValue={draft.maximum}
                onValueChange={maximum => setDraft(current => ({ ...current, maximum }))} /></label>
            </div>
          </div>
          {filterError && <p className={styles.error} role="alert">{filterError}</p>}
        </form>

        {activeFields.length > 0 && <div className={styles.activeFilters} aria-label="Tətbiq olunan filtrlər">
          {activeFields.map(key => <button key={key} type="button" aria-label={`${activeFieldLabels[key]} filtrini sil`} onClick={() => {
            setFilters({ ...filters, [key]: "" });
            setDraft({ ...draft, [key]: "" });
          }}>{activeFieldLabels[key]} {filters[key]} <X size={13} aria-hidden="true" /></button>)}
          <button type="button" className={styles.clearFilters} onClick={resetFilters}>Təmizlə</button>
        </div>}
      </section>
      <section className={`search-results ${styles.results}`} aria-labelledby="plate-results-heading">
        <div className={styles.resultsHeading}>
          <h2 id="plate-results-heading">Sınaq elanları</h2>
          <span aria-live="polite">{visibleListings.length} elan</span>
        </div>
        {visibleListings.length > 0 ? <div className="listing-grid">
          {visibleListings.map(listing => <PlateCard key={listing.id} listing={listing} />)}
        </div> : <p className={styles.empty}>Bu seçimlərə uyğun sınaq elanı yoxdur.</p>}
      </section>
      <details className={styles.viewer}>
        <summary>Nişanın görünüşünə bax</summary>
        <div role="region" aria-label="Nömrə önizləməsi"><PlateViewer plate={previewNumber} compact /></div>
      </details>
    </div>
  );
}
