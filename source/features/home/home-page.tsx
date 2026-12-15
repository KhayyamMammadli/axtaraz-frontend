import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { BusinessShortcut } from "./premium-businesses";
import { PremiumBusinessesCarousel } from "./premium-businesses-carousel";
import { getHomeData } from "./home-api";
import { HomeListings } from "./home-listings";
import { getOwnerships } from "@/features/ownerships/api";
import { isFeaturedBusiness } from "@/features/ownerships/featured-business";
import { PostCard } from "@/features/posts/post-card";
import { getListingCatalog } from "@/features/listings/catalog-api";
import { orderRootCategories } from "@/features/listings/catalog-order";
import { categoryHref } from "@/features/listings/catalog-tree";
import { CatalogPhotoIcon } from "@/components/catalog-photo-icon";
import { getCatalogCategoryIcon } from "@/components/catalog-category-icons";
import { HomeCategoryShortcuts } from "./home-category-shortcuts";
import type { CatalogCategory } from "@/features/listings/catalog-tree";
import type { Listing } from "@/features/listings/data";
import styles from "./home-page.module.css";

const desktopShortcutCount = 8;
const shortcutLabels: Partial<Record<number, string>> = {
  3: "Daşınmaz əmlak", 6: "Şəxsi əşyalar", 8: "Ev və bağ", 14: "Ehtiyat hissələri",
  15: "Geyimlər", 16: "Gözəllik və sağlamlıq", 17: "Hobbi və asudə", 23: "Hazır bizneslər",
  24: "Tibbi məhsullar", 25: "Zinət əşyaları", 26: "Restoran və kafe", 27: "Qida məhsulları",
};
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
  const ordered = orderRootCategories(catalog);
  const shortcuts = ordered.slice(0, desktopShortcutCount);
  const remaining = ordered.slice(desktopShortcutCount);
  // The home API curates its own list, so also include any eligible businesses from the public directory.
  const homeBusinesses = new Map(ownerships.map(business => [business.id, business]));
  for (const business of directory.filter(isFeaturedBusiness)) homeBusinesses.set(business.id, business);

  const featuredBusinesses = [...homeBusinesses.values()].filter(isFeaturedBusiness);
  const hasBusinesses = featuredBusinesses.length > 0;

  return (
    <div className={`page-shell ${styles.homePage}`}>
      <h1 className="sr-only">Axtar.az — elanlar, bizneslər və xidmətlər</h1>
      {shortcuts.length > 0 && <HomeCategoryShortcuts featured={shortcuts.map(categoryShortcut)}
        remaining={remaining.length ? remaining.map(categoryShortcut) : null} />}
      {hasBusinesses && <BusinessShortcut businesses={featuredBusinesses} />}
      <HomeListings initial={listings} numberPreview={showNumberPreview ? numberCardPreview : undefined}
        businesses={hasBusinesses && <PremiumBusinessesCarousel key="featured-businesses" businesses={featuredBusinesses} />} banner={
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
          <h2>Bloqlar</h2>
          <Link href="/posts">Hamısı <ArrowUpRight size={18} aria-hidden="true" /></Link>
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
