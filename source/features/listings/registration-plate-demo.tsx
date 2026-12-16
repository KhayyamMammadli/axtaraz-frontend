"use client";

import { useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { NumericFilterInput } from "@/features/filters/numeric-filter-input";
import { priceRangeError } from "@/features/search/price-range";
import { PlateViewer } from "./plate-viewer";
import { PlateSearchControls } from "./registration-plate-search";
import { ListingCard } from "./listing-card";
import type { Listing } from "./data";
import { matchesDemoPlate, type DemoPlateFilters as FilterFields } from "./number-demo-filters";
import { emptyPlateSearch, type PlateNumber } from "./registration-plates";
import styles from "./registration-plate-demo.module.css";

const emptyFilters: FilterFields = { ...emptyPlateSearch, minimum: "", maximum: "" };

// Show both formats without changing a sample's layout when the filtered order changes.
const shortPlates = new Set(["sample-60-2", "sample-60-5", "sample-60-6"]);

export function RegistrationPlateDemo({ listings, previewNumber }: { listings: Listing[]; previewNumber: PlateNumber }) {
  const [draft, setDraft] = useState<FilterFields>(emptyFilters);
  const [filters, setFilters] = useState<FilterFields>(emptyFilters);
  const [filterError, setFilterError] = useState("");
  const { region, firstLetter, secondLetter, serial } = draft;

  const visibleListings = listings.filter(listing => matchesDemoPlate(listing, filters));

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
        <h1>Qeydiyyat nişanları · Sınaq</h1>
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
          {visibleListings.map(listing => <ListingCard key={listing.id} listing={listing}
            preview={{ plateLayout: shortPlates.has(listing.id) ? "short" : "long" }} />)}
        </div> : <p className={styles.empty}>Bu seçimlərə uyğun sınaq elanı yoxdur.</p>}
      </section>
      <details className={styles.viewer}>
        <summary>Nişanın görünüşünə bax</summary>
        <div role="region" aria-label="Nömrə önizləməsi"><PlateViewer plate={previewNumber} compact /></div>
      </details>
    </div>
  );
}
