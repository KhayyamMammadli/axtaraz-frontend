import { withLocalBusiness } from "@/features/ownerships/local-business";
import styles from "@/features/ownerships/business-directory.module.css";
import { SearchMark } from "@/components/search-mark";
import type { Metadata } from "next";
import { LoginLink } from "@/features/auth/login-link";
import Link from "next/link";
import { BusinessDirectoryFilters } from "@/features/ownerships/business-directory-filters";
import { BusinessResults } from "@/components/hybrid-directory";
import { getOwnerships } from "@/features/ownerships/api";
import { businessDirectory, businessDirectoryHref, type BusinessQuery } from "@/features/ownerships/filter-config";

export const metadata: Metadata = {
  title: "Bizneslər",
  description: "Axtar.az premium biznesləri",
  alternates: { canonical: "/ownerships" },
};

export default async function OwnershipsPage({ searchParams }: { searchParams: Promise<BusinessQuery> }) {
  const [all, query] = await Promise.all([getOwnerships(), searchParams]);
  const { results, pageItems, page, lastPage, ...filters } = businessDirectory(withLocalBusiness(all), query);

  return (
    <div className="page-shell directory-page">
      <h1 className="sr-only">Bütün bizneslər</h1>
      <BusinessDirectoryFilters {...filters} count={results.length} />
      <p className={styles.summary} role="status">
        {filters.title && <span>Bizneslər · “{filters.title}”</span>}
        <strong>{results.length ? `${results.length} biznes` : "Uyğun biznes tapılmadı."}</strong>
        {!!filters.selected.delivery?.length && <span>Yalnız çatdırılmanı açıq qeyd edən bizneslər göstərilir.</span>}
        {!results.length && <Link href="/ownerships">Bütün bizneslərə bax</Link>}
      </p>
      {results.length > 0 && !filters.selected.sort && <p><small>✓ Seçilmiş bizneslər əvvəl göstərilir. Premium paket də bu üstünlüyü verir.</small></p>}
      <BusinessResults items={results} scope={businessDirectoryHref(filters.title, filters.selected, 1)} />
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
