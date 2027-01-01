import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { UserRound } from "lucide-react";
import { SearchButton } from "@/components/search-button";
import { SearchMark } from "@/components/search-mark";
import { getIndividualSellerListing } from "@/features/listings/api";
import { ListingCard } from "@/features/listings/listing-card";
import { sampleSellerInventory } from "@/features/listings/sample-seller";
import { sampleCatalog } from "@/features/search/sample-catalog";
import { localSamplesEnabled } from "@/features/search/sample-access";
import { sellerInventory } from "@/features/listings/seller-inventory";
import { publicInventory } from "@/features/search/public-search";
import styles from "./seller.module.css";

export const metadata: Metadata = { title: "Satıcının elanları", robots: { index: false } };

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function SellerPage({ params, searchParams }: Props) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const sample = localSamplesEnabled() && /^sample-\d+-\d+$/.test(slug);
  if (!sample && (!/^[1-9]\d*$/.test(slug) || !Number.isSafeInteger(Number(slug)))) notFound();
  const term = typeof query.title === "string" ? query.title.trim().slice(0, 120) : "";
  const ad = typeof query.ad === "string" ? query.ad : "";
  const page = typeof query.page === "string" && /^[1-9]\d?$/.test(query.page) ? Number(query.page) : 1;
  const result = sample ? sampleSellerInventory(slug, await sampleCatalog(), term, page)
    : await sellerInventory(Number(slug), ad, term, page, await publicInventory(), getIndividualSellerListing);
  if (!result) notFound();
  const { seller, products, origin, hasMore, incomplete } = result;
  const path = `/seller/${slug}`;
  const pageHref = (value: number) => ({
    pathname: path, query: { ad: origin, ...(term && { title: term }), page: value },
  });

  return <main className={styles.page}>
    <header className={styles.profile}>
      <span className={styles.avatar}><UserRound size={28} aria-hidden="true" /></span>
      <div>
        <small>{"business" in result && result.business ? "Biznes" : "Fərdi satıcı"}</small>
        <h1>{seller.name}</h1>
        {seller.responseTime && <small>Tipik cavab müddəti · {seller.responseTime}</small>}
        {!term && (seller.listingCount !== undefined || (!incomplete && page === 1 && products.length > 0)) &&
          <small>{seller.listingCount ?? `Ən azı ${products.length}`} aktiv elan</small>}
      </div>
    </header>
    <section aria-label="Satıcının elanları">
      <div className={styles.toolbar}>
        <h2>Satıcının elanları</h2>
        <form action={path} role="search">
          <input name="ad" type="hidden" value={origin} />
          <label>
            <SearchMark size={18} />
            <input type="search" name="title" aria-label="Satıcının elanlarında axtar" placeholder="Elanlarda axtar" defaultValue={term} maxLength={120} />
          </label>
          <SearchButton label="Elanlarda axtar" />
        </form>
      </div>
      {incomplete && <p role="status">Bəzi elanları yükləmək mümkün olmadı.</p>}
      <div className="listing-grid">{products.map(item => <ListingCard key={item.id} listing={item} />)}</div>
      {!products.length && <p>Bu səhifədə uyğun elan tapılmadı.</p>}
      {!products.length && term && <nav className={styles.actions} aria-label="Digər axtarış seçimləri">
        <Link prefetch={false} href={{ pathname: path, query: { ad: origin } }}>Sorğunu sil</Link>
        <Link prefetch={false} href={{ pathname: "/full-search", query: { title: term } }}>Bütün saytda axtar</Link>
      </nav>}
      <nav className={styles.actions} aria-label="Satıcının elan səhifələri">
        {page > 1 && <Link prefetch={false} href={pageHref(page - 1)}>Əvvəlki</Link>}
        {term && <Link prefetch={false} href={seller.href}>Axtarışı təmizlə</Link>}
        {hasMore && <Link prefetch={false} href={pageHref(page + 1)}>Növbəti</Link>}
      </nav>
    </section>
  </main>;
}
