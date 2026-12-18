import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { MobileNumberSearch } from "@/features/listings/mobile-number-search";
import { ListingCard } from "@/features/listings/listing-card";
import { localSamplesEnabled } from "@/features/search/sample-access";
import { getLocalSamples } from "@/features/search/local-samples";
import { MOBILE_NUMBERS_CATEGORY, mobileNumberMatches, parseMobileNumberQuery } from "@/features/listings/mobile-numbers";

export const metadata: Metadata = {
  title: "Mobil nömrələr — yerli sınaq",
  formatDetection: { telephone: false },
  robots: { index: false, follow: false },
};

export default async function MobileNumberDemoPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (!localSamplesEnabled()) notFound();

  const params = await searchParams;
  const query = parseMobileNumberQuery(key => {
    const value = params[key];
    return Array.isArray(value) ? value[0] : value;
  });
  const results = getLocalSamples(MOBILE_NUMBERS_CATEGORY).filter(item =>
    item.mobileNumber && (!query || mobileNumberMatches(item.mobileNumber, query)));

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
            {results.map(item => <ListingCard key={item.id} listing={item} />)}
          </div>
        ) : <p className="empty-state">Bu seçimlərə uyğun sınaq elanı yoxdur.</p>}
      </div>
    </div>
  );
}
