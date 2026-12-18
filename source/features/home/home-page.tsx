import { withLocalGuides } from "@/features/posts/local-guides";
import { publicInventory } from "@/features/search/public-search";
import { resolvePostLinks } from "@/features/posts/related-listings";
import type { BlogPost } from "@/features/posts/api";
import { DiscoveryTracker } from "@/features/home/discovery-tracker";
import { withLocalBusiness } from "@/features/ownerships/local-business";
import { Suspense } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { PremiumBusinesses } from "./premium-businesses";
import { getHomeData } from "./home-api";
import { getHomeFeed } from "./feed-api";
import { HomeListings } from "./home-listings";
import { getOwnerships } from "@/features/ownerships/api";
import { isFeaturedBusiness } from "@/features/ownerships/featured-business";
import { PostCard } from "@/features/posts/post-card";
import { HomeCategoryShortcuts } from "./home-category-shortcuts";
import { trainingListings } from "@/features/ownerships/training-inventory";
import { getNumberCardPreview } from "@/features/search/local-samples";
import styles from "./home-page.module.css";

type HomeProps = { showNumberPreview: boolean; latest: boolean };

export function HomePage(props: HomeProps) {
  return <div className={`page-shell ${styles.homePage}`}>
    <h1 className="sr-only">Axtar.az — elanlar, bizneslər və xidmətlər</h1>
    <DiscoveryTracker />
      <HomeCategoryShortcuts />
    <Suspense fallback={<p role="status">Elanlar yüklənir…</p>}><HomeContent {...props}/></Suspense>
  </div>;
}

async function HomeContent({ showNumberPreview, latest }: HomeProps) {
  const [{ feed: listings, posts: homePosts, ownerships }, directory, newest] = await Promise.all([
    getHomeData(), getOwnerships(), getHomeFeed("latest").catch(() => null),
  ]);
  const posts = withLocalGuides(homePosts);
  // The home API curates its own list, so also include any eligible businesses from the public directory.
  const homeBusinesses = new Map(ownerships.map(business => [business.id, business]));
  for (const business of directory.filter(isFeaturedBusiness)) homeBusinesses.set(business.id, business);

  return (
    <>
      <PremiumBusinesses businesses={withLocalBusiness([...homeBusinesses.values()])} />
      <HomeListings key={latest ? "latest" : "premium"} initialTab={latest ? "latest" : "premium"}
        initial={listings} newest={newest} courses={trainingListings().filter(item => item.priceAmount)} numberPreview={showNumberPreview ? getNumberCardPreview() : undefined} banner={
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
