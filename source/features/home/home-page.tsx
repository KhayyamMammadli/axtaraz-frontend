import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PremiumBusinesses } from "./premium-businesses";
import { getHomeData } from "./home-api";
import { HomeListings } from "./home-listings";
import { getOwnerships } from "@/features/ownerships/api";
import { isFeaturedBusiness } from "@/features/ownerships/featured-business";
import { PostCard } from "@/features/posts/post-card";
import { getListingCatalog } from "@/features/listings/catalog-api";
import { categoryHref } from "@/features/listings/catalog-tree";
import { CatalogPhotoIcon } from "@/components/catalog-photo-icon";
import { getCatalogCategoryIcon } from "@/components/catalog-category-icons";
import { HomeCategoryShortcuts } from "./home-category-shortcuts";
import type { CatalogCategory } from "@/features/listings/catalog-tree";
import type { Listing } from "@/features/listings/data";
import styles from "./home-page.module.css";

const featuredCategoryIds = [2, 1, 3, 4, 6, 8, 22, 9];
const shortcutLabels: Partial<Record<number, string>> = { 3: "Daşınmaz əmlak", 6: "Şəxsi əşyalar", 8: "Ev və bağ" };
const numberCardPreview: [Listing, Listing] = [
  {
    id: "preview-registration-plate", slug: "preview-registration-plate", title: "Qeydiyyat nişanı",
    price: "3.200 ₼", location: "Bakı", age: "Bu gün", image: "",
    registrationPlate: { region: "77", series: "LP", serial: "727" },
  },
  {
    id: "preview-mobile-number", slug: "preview-mobile-number", title: "Azercell mobil nömrəsi",
    price: "120 ₼", location: "Bakı", age: "Bu gün", image: "",
    mobileNumber: { prefix: "50", digits: "7070101" },
  },
];

function categoryShortcut({ id, title }: CatalogCategory) {
  const Icon = getCatalogCategoryIcon(id);
  return (
    <Link key={id} href={categoryHref(id)} prefetch={false} className={styles.category} title={title}>
      <span className={styles.icon} aria-hidden="true">
        <CatalogPhotoIcon categoryId={id} size={53} fallback={<Icon size={28} strokeWidth={1.7} />} />
      </span>
      <span className={styles.categoryLabel}>{shortcutLabels[id] ?? title}</span>
    </Link>
  );
}

export async function HomePage({ showNumberPreview }: { showNumberPreview: boolean }) {
  const [{ feed: listings, posts, ownerships }, directory, catalog] = await Promise.all([
    getHomeData(), getOwnerships(), getListingCatalog().catch(() => []),
  ]);
  const rootCategories = new Map(catalog.map(category => [category.id, category]));
  const shortcuts = featuredCategoryIds.flatMap(id => {
    const category = rootCategories.get(id);
    return category ? [category] : [];
  });
  const remaining = catalog.filter(category => !featuredCategoryIds.includes(category.id));
  // The home API curates its own list, so also include any eligible businesses from the public directory.
  const homeBusinesses = new Map(ownerships.map(business => [business.id, business]));
  for (const business of directory.filter(isFeaturedBusiness)) homeBusinesses.set(business.id, business);

  return (
    <div className={`page-shell ${styles.homePage}`}>
      <h1 className="sr-only">Axtar.az — elanlar, bizneslər və xidmətlər</h1>
      {shortcuts.length > 0 && <HomeCategoryShortcuts featured={shortcuts.map(categoryShortcut)}
        remaining={remaining.length ? remaining.map(categoryShortcut) : null} />}
      <PremiumBusinesses businesses={[...homeBusinesses.values()]} />
      <HomeListings initial={listings} numberPreview={showNumberPreview ? numberCardPreview : undefined} banner={
      <section key="home-feed-promo" className="infinity-promo-banner">
        <div className="infinity-promo-banner__content">
          <h2>Axtar.az&apos;da elan yerləşdir, satışların artsın.</h2>
          <p>Elanınızı yerləşdirin və daha çox insana çatdırın.</p>
          <Link href="/ad/create" className="infinity-promo-banner__button">
            <img src="/img/plus.svg" alt="" /> Yeni
          </Link>
        </div>
        <div className="infinity-promo-banner__visual">
          <img className="infinity-promo-banner__image" src="/img/hand.svg" alt="" />
        </div>
      </section>
      }/>
      <section className="blog-section">
        <div className="section-heading blog-heading">
          <div>
            <h2><img src="/img/blog-book.svg" alt="" /> Bloglar</h2>
            <p>Daha düzgün qərar verməyiniz üçün faydalı bloglar</p>
          </div>
          <Link href="/posts">Hamısına bax <ArrowRight size={15} /></Link>
        </div>
        {posts.length ? (
          <div className="blog-directory">
            {posts.slice(0, 4).map(post => <PostCard key={post.id} post={post} />)}
          </div>
        ) : <p>Hazırda göstəriləcək bloq yoxdur.</p>}

      </section>
    </div>
  );
}
