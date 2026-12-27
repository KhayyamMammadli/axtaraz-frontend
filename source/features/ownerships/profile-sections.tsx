import type { ReviewAccess } from "./review-composer";
import type { Ownership } from "./api";
import { ProfileReviews } from "./profile-trust-sections";
import type { Listing } from "@/features/listings/data";
import { BusinessListingGrid } from "./business-listing-grid";
import type { BlogPost } from "@/features/posts/api";
import { PostCard } from "@/features/posts/post-card";
import styles from "./business-profile.module.css";

type Props = { business: Ownership; active: string; reviewAccess: ReviewAccess; discounts: Listing[]; posts: BlogPost[] };

export function ProfileSections({ active, discounts, posts, business, reviewAccess }: Props) {
  return <>
    {active === "discounts" && discounts.length > 0 && <section className={styles.section} id="business-discounts">
      <h2>Kampaniyalar <span>{discounts.length}</span></h2>
      <BusinessListingGrid items={discounts} profileId={business.id}/>
    </section>}
    {active === "posts" && posts.length > 0 && <section className={styles.section} id="business-posts">
      <h2>Bloqlar</h2>
      <div className={styles.posts}>{posts.map(post => <PostCard key={post.id} post={post}/>)}</div>
    </section>}
    {active === "ratings" && <ProfileReviews key={business.id} business={business} access={reviewAccess}/>}
  </>;
}
