import styles from "@/features/ownerships/business-directory.module.css";
import { SearchMark } from "@/components/search-mark";
import { ArrowRight, Check, Star, User } from "lucide-react";
import type { Metadata } from "next";
import { LoginLink } from "@/features/auth/login-link";
import Link from "next/link";
import { BusinessDirectoryFilters } from "@/features/ownerships/business-directory-filters";
import { BusinessResults } from "@/components/hybrid-directory";
import { localBusinessPreviews } from "@/features/ownerships/local-businesses";
import { getOwnerships } from "@/features/ownerships/api";
import { shuffled } from "@/features/ownerships/business-cards";
import { businessDirectory, businessDirectoryHref, type BusinessQuery } from "@/features/ownerships/filter-config";

export const metadata: Metadata = {
  title: "Bizneslər",
  description: "Axtar.az premium biznesləri",
  alternates: { canonical: "/ownerships" },
};

export default async function OwnershipsPage({ searchParams }: { searchParams: Promise<BusinessQuery> }) {
  const [all, query] = await Promise.all([getOwnerships(), searchParams]);
  // A new random order on every visit; the default sort is stable, so featured businesses still come first
  const { cards, results, pageItems, page, lastPage, ...filters } = businessDirectory(shuffled(all), query, localBusinessPreviews(all));

  return (
    <div className="page-shell directory-page">
      <div className={styles.heading}>
        <h1>Bizneslər</h1>
        <span role="status">{results.length}<span className="sr-only"> biznes</span></span>
      </div>
      <BusinessDirectoryFilters {...filters} count={results.length} />
      {!results.length ? (
        <p className={styles.summary}>Uyğun biznes tapılmadı. <Link prefetch={false} href="/ownerships">Bütün bizneslərə bax</Link></p>
      ) : filters.selected.delivery?.length ? (
        <p className={styles.summary}>Yalnız çatdırılmanı açıq qeyd edən bizneslər göstərilir.</p>
      ) : null}
      <BusinessResults items={cards} scope={businessDirectoryHref(filters.title, filters.selected, 1)} />
      <section className="business-promo">
        <span className="business-promo-icon" aria-hidden="true"><Check className="business-promo-glyph" size="1em" strokeWidth={3}/></span>
        <div>
          <h2>Biznesiniz daha çox görünsün.</h2>
          <p>Seçilmiş olun və minlərlə müştəriyə çatın.</p>
          <ul className="business-promo-benefits">
            <li><SearchMark size={13} className="business-promo-glyph"/>Axtarışlarda ön sıralarda</li>
            <li><User className="business-promo-glyph" size="1em" fill="currentColor" aria-hidden="true"/>Daha çox baxış</li>
            <li><Star className="business-promo-glyph" size="1em" aria-hidden="true"/>Daha çox müştəri</li>
          </ul>
        </div>
        <LoginLink>Seçilmiş ol <ArrowRight className="business-promo-glyph" size="1em" strokeWidth={3} aria-hidden="true"/></LoginLink>
      </section>
    </div>
  );
}
