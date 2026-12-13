import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PremiumBusinesses } from "./premium-businesses";
import { getHomeData } from "./home-api";
import { HomeListings } from "./home-listings";
import { getOwnerships } from "@/features/ownerships/api";
import { isFeaturedBusiness } from "@/features/ownerships/featured-business";
import { PostCard } from "@/features/posts/post-card";

export async function HomePage() {
  const [{ feed: listings, posts, ownerships }, directory] = await Promise.all([getHomeData(), getOwnerships()]);
  // The home API curates its own list, so also include any eligible businesses from the public directory.
  const homeBusinesses = new Map(ownerships.map(business => [business.id, business]));
  for (const business of directory.filter(isFeaturedBusiness)) homeBusinesses.set(business.id, business);

  return (
    <div className="page-shell">
      <h1 className="sr-only">Axtar.az — elanlar, bizneslər və xidmətlər</h1>
      <PremiumBusinesses businesses={[...homeBusinesses.values()]} />
      <HomeListings initial={listings} banner={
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
