import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { MobileNumberSearch } from "@/features/listings/mobile-number-search";
import { ListingCard } from "@/features/listings/listing-card";
import { mobileNumberMatches, mobileNumberText, parseMobileNumberQuery } from "@/features/listings/mobile-numbers";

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
              <ListingCard
                key={mobileNumberText(number)}
                listing={{
                  id: mobileNumberText(number), slug: "", title: label ? `${label} mobil nömrəsi` : "Mobil nömrə",
                  price: `${price} ₼`, location: "", age: "", image: "", mobileNumber: number,
                }}
                preview={{}}
              />
            ))}
          </div>
        ) : <p className="empty-state">Bu seçimlərə uyğun sınaq elanı yoxdur.</p>}
      </div>
    </div>
  );
}
