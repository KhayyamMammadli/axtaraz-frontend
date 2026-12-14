import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { MobileNumberSearch } from "@/features/listings/mobile-number-search";
import { MobileNumberPreview } from "@/features/listings/mobile-number-preview";
import { mobileNumberMatches, mobileNumberText, parseMobileNumberQuery } from "@/features/listings/mobile-numbers";
import styles from "@/features/listings/mobile-number.module.css";

export const metadata: Metadata = {
  title: "Mobil nömrələr — yerli sınaq",
  robots: { index: false, follow: false },
};

const sampleListings = [
  { number: { prefix: "50", digits: "7070101" }, price: 120, label: "Azercell" },
  { number: { prefix: "50", digits: "7170202" }, price: 175, label: "Azercell" },
  { number: { prefix: "50", digits: "7270303" }, price: 220 },
  { number: { prefix: "50", digits: "7700404" }, price: 150 },
  { number: { prefix: "50", digits: "0670505" }, price: 90 },
  { number: { prefix: "51", digits: "7370606" }, price: 130 },
  { number: { prefix: "55", digits: "7470707" }, price: 190 },
  { number: { prefix: "70", digits: "7570808" }, price: 210 },
];

export default async function MobileNumberDemoPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (process.env.NODE_ENV !== "development") notFound();

  const params = await searchParams;
  const query = parseMobileNumberQuery(key => {
    const value = params[key];
    return Array.isArray(value) ? value[0] : value;
  });
  const results = query
    ? sampleListings.filter(({ number }) => mobileNumberMatches(number, query))
    : sampleListings;

  return (
    <div className="page-shell-wide search-page">
      <div className="listing-category-heading">
        <div className="listing-category-title"><h1>Mobil nömrə sınaq elanları</h1></div>
      </div>
      <Suspense><MobileNumberSearch applied={query} showCreateLink={false} /></Suspense>
      <div className="search-results">
        <p className="results-toolbar" role="status">{results.length} sınaq elanı</p>
        {results.length ? (
          <div className="listing-grid" aria-label="Sınaq nəticələri">
            {results.map(({ number, price, label }) => (
              <article className="listing-card" key={mobileNumberText(number)}>
                <div className="listing-photo">
                  <div className={styles.numberStage}><MobileNumberPreview number={number} compact /></div>
                </div>
                <div className={`listing-info ${styles.cardInfo}`}>
                  <p className="listing-price">{price} ₼</p>
                  {label && <div className="listing-title">{label}</div>}
                </div>
              </article>
            ))}
          </div>
        ) : <p className="empty-state">Bu seçimlərə uyğun sınaq elanı yoxdur.</p>}
      </div>
    </div>
  );
}
