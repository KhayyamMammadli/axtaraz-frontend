import { withLocalGuides } from "@/features/posts/local-guides";
import { publicInventory } from "@/features/search/public-search";
import { resolvePostLinks } from "@/features/posts/related-listings";
import type { BlogPost } from "@/features/posts/api";
import { DiscoveryTracker } from "@/features/home/discovery-tracker";
import { Suspense } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { PremiumBusinesses } from "./premium-businesses";
import { getHomeData } from "./home-api";
import { readVipPage } from "./vip-feed";
import { discountPreview } from "./discount-preview";
import { getHomeFeed } from "./feed-api";
import { HomeListings } from "./home-listings";
import { getOwnerships } from "@/features/ownerships/api";
import { isFeaturedBusiness } from "@/features/ownerships/featured-business";
import { shuffled } from "@/features/ownerships/business-cards";
import { PostCard } from "@/features/posts/post-card";
import { HomeCategoryShortcuts } from "./home-category-shortcuts";
import { homeCategories } from "./home-categories";
import { getListingCatalog } from "@/features/listings/catalog-api";
import { trialSlug, withTrialPrice } from "@/features/search/sample-discount";
import { getLocalSampleDetail, getNumberCardPreview } from "@/features/search/local-samples";
import styles from "./home-page.module.css";

type HomeProps = { showNumberPreview: boolean; showDiscountPreview: boolean; tab: "premium" | "latest" | "vip" | "sale" };

/**
 * Root categories with their API images for the first screen. The catalog is Redis-cached in api.axtar.az; a slow
 * answer does not hold the page: after 1.5 s the shortcuts start without it and the header catalog fills them in.
 */
async function shortcutCategories() {
  const timeout = new Promise<[]>(resolve => setTimeout(() => resolve([]), 1500));
  const tree = await Promise.race([getListingCatalog().catch(() => []), timeout]);
  return homeCategories(tree);
}

export async function HomePage(props: HomeProps) {
  const categories = await shortcutCategories();
  return <div className={`page-shell ${styles.homePage}`}>
    <h1 className="sr-only">Axtar.az — elanlar, bizneslər və xidmətlər</h1>
    <DiscoveryTracker />
      <HomeCategoryShortcuts initial={categories} />
    {/* The fallback holds a screen of height: without it the footer showed right under the categories and jumped
        down when the streamed feed arrived (PageSpeed CLS 0.58 on desktop) */}
    <Suspense fallback={<p role="status" className={styles.feedFallback}>Elanlar yüklənir…</p>}><HomeContent {...props}/></Suspense>
  </div>;
}

async function HomeContent({ showNumberPreview, showDiscountPreview, tab }: HomeProps) {
  const [{ feed: listings, posts: homePosts, ownerships }, directory, newest, selected] = await Promise.all([
    getHomeData(), getOwnerships(), getHomeFeed("latest").catch(() => null),
    showDiscountPreview ? discountPreview() : tab === "vip" || tab === "sale" ? getHomeFeed(tab).catch(() => null) : null,
  ]);
  const first = tab === "vip" && selected && listings
    ? await readVipPage(1, null, async source => source === "vip" ? selected : listings)
    : tab === "sale" ? selected : tab === "vip" ? null : listings;
  const trial = getLocalSampleDetail(trialSlug);
  const samples = trial ? (await withTrialPrice([trial])).filter(row => row.priceDropAt) : [];
  const posts = withLocalGuides(homePosts);
  // The home API curates its own list, so also include any eligible businesses from the public directory.
  const homeBusinesses = new Map(ownerships.map(business => [business.id, business]));
  for (const business of directory.filter(isFeaturedBusiness)) homeBusinesses.set(business.id, business);

  return (
    <>
      <PremiumBusinesses businesses={shuffled([...homeBusinesses.values()])} />
      <HomeListings key={showDiscountPreview ? "sale-preview" : tab} initialTab={tab} first={first} asOf={Date.now()} salePreview={showDiscountPreview}
        initial={listings} newest={newest} local={samples} numberPreview={showNumberPreview ? getNumberCardPreview() : undefined} banner={
      <section key="home-feed-promo" className="infinity-promo-banner">
        <div className="infinity-promo-banner__content">
          <h2>Axtar.az&apos;da elan yerləşdir, satışların artsın.</h2>
          <p>Elanınızı yerləşdirin və daha çox insana çatdırın.</p>
          <Link prefetch={false} href="/ad/create" className="infinity-promo-banner__button">
            <img src="/img/plus.svg" alt="" /> Yeni
          </Link>
        </div>
        <div className="infinity-promo-banner__visual">
          <img className="infinity-promo-banner__image" src="/img/hand.webp" alt="" width={1240} height={190} loading="lazy" decoding="async" />
        </div>
      </section>
      }/>
      <section className="blog-section">
        <div className="section-heading blog-heading">
          <h2>Bloqlar</h2>
          <Link prefetch={false} href="/posts">Hamısı <ArrowUpRight size={18} aria-hidden="true" /></Link>
        </div>
        {posts.length ? (
          <div className="blog-directory">
            <Suspense fallback={<p role="status">Bloqlar yüklənir…</p>}>
              <HomePostCards posts={posts.slice(0, 4)}/>
            </Suspense>
          </div>
        ) : <p>Hazırda göstəriləcək bloq yoxdur.</p>}

      </section>
    </>
  );
}

async function HomePostCards({ posts }: { posts: BlogPost[] }) {
  const cards = posts.some(post => post.related_products?.length)
    ? resolvePostLinks(posts, await publicInventory()) : posts;
  return cards.map(post => <PostCard key={post.id} post={post} />);
}
