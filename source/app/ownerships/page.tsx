import { SearchMark } from "@/components/search-mark";
import type { Metadata } from "next";
import { LoginLink } from "@/features/auth/login-link";
import { SearchFilterBar } from "@/features/filters/search-filters";
import { BusinessCard } from "@/features/home/premium-businesses-carousel";
import { getOwnerships, type Ownership } from "@/features/ownerships/api";
import { isFeaturedBusiness } from "@/features/ownerships/featured-business";
import { businessFilterConfig } from "@/features/ownerships/filter-config";

export const metadata: Metadata = {
  title: "Bizneslər",
  description: "Axtar.az premium biznesləri",
  alternates: { canonical: "/ownerships" },
};

export default async function OwnershipsPage({ searchParams }: { searchParams: Promise<{ title?: string | string[] }> }) {
  const raw = (await searchParams).title;
  const term = (Array.isArray(raw) ? raw[0] : raw)?.trim().toLocaleLowerCase("az") ?? "";
  const businesses = (await getOwnerships()).filter(business =>
    business.status === "active" && (!term || business.title.toLocaleLowerCase("az").includes(term))
  );
  const featured: Ownership[] = [];
  const regular: Ownership[] = [];
  for (const business of businesses) {
    (isFeaturedBusiness(business) ? featured : regular).push(business);
  }

  return (
    <div className="page-shell directory-page">
      <h1 className="sr-only">Bütün bizneslər</h1>
      <SearchFilterBar config={businessFilterConfig} resultCount={businesses.length} />
      <div className="business-grid directory-business-grid bcard-grid">
        {[...featured, ...regular].map(business => <BusinessCard key={business.id} business={business} showcase />)}
      </div>
      <section className="business-promo">
        <span className="business-promo-icon" aria-hidden="true"><i className="business-promo-glyph">&#xf00c;</i></span>
        <div>
          <h2>Biznesiniz daha çox görünsün.</h2>
          <p>Seçilmiş olun və minlərlə müştəriyə çatın.</p>
          <ul className="business-promo-benefits">
            <li><SearchMark size={13} className="business-promo-glyph"/>Axtarışlarda ön sıralarda</li>
            <li><i className="business-promo-glyph" aria-hidden="true">&#xf007;</i>Daha çox baxış</li>
            <li><i className="business-promo-glyph" aria-hidden="true">&#xf006;</i>Daha çox müştəri</li>
          </ul>
        </div>
        <LoginLink>Seçilmiş ol <i className="business-promo-glyph" aria-hidden="true">&#xf061;</i></LoginLink>
      </section>
    </div>
  );
}
