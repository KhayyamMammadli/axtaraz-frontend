import type { ReviewAccess } from "./review-composer";
import type { profileTrust } from "./profile-trust";
import { ProfileTrustSections } from "./profile-trust-sections";
import { BookOpen, Percent } from "lucide-react";
import type { Listing } from "@/features/listings/data";
import { BusinessListingGrid } from "./business-listing-grid";
import type { BlogPost } from "@/features/posts/api";
import { PostCard } from "@/features/posts/post-card";
import styles from "./business-profile.module.css";

type Props = {
  trust: ReturnType<typeof profileTrust>;
  active: string;
  reviewAccess: ReviewAccess;
  preview: boolean;
  discounts: Listing[];
  posts: BlogPost[];
};

export function ProfileSections({ active, preview, discounts, posts, trust, reviewAccess }: Props) {
  return <>
    {active === "discounts" && (discounts.length > 0 || preview) && <section className={styles.section} id="business-discounts">
      <h2>Kampaniyalar {discounts.length > 0 && <span>{discounts.length}</span>}</h2>
      {discounts.length ? <BusinessListingGrid items={discounts} profileId={trust.id}/> : <div className={styles.detailBlock}><Percent size={22}/><div><small>Nümunə kampaniya</small>
        <strong>Seçilmiş məhsullara 15% endirim</strong><p>Bu həftə sonunadək</p></div></div>}
    </section>}
    {active === "posts" && (posts.length > 0 || preview) && <section className={styles.section} id="business-posts">
      <h2>Bloqlar</h2>
      {posts.length ? <div className={styles.posts}>{posts.map(post => <PostCard key={post.id} post={post}/>)}</div>
        : <div className={styles.detailBlock}><BookOpen size={22}/><div><small>Nümunə bloq</small>
          <strong>Məhsul seçərkən nələrə diqqət etməli?</strong><p>Komandamızdan alış üçün üç məsləhət</p></div></div>}
    </section>}
    <ProfileTrustSections active={active} preview={preview} trust={trust} reviewAccess={reviewAccess} />
  </>;
}
