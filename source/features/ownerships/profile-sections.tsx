import { BookOpen, MapPin, Percent, Star } from "lucide-react";
import type { Listing } from "@/features/listings/data";
import { ListingCard } from "@/features/listings/listing-card";
import type { BlogPost } from "@/features/posts/api";
import { PostCard } from "@/features/posts/post-card";
import styles from "./business-profile.module.css";

type Props = {
  active: string;
  preview: boolean;
  discounts: Listing[];
  posts: BlogPost[];
  count: number;
  views?: number;
};

export function ProfileSections({ active, preview, discounts, posts, count, views }: Props) {
  const home = active === "home";
  return <>
    {(home || active === "discounts") && (discounts.length > 0 || preview) && <section className={styles.section} id="business-discounts">
      <h2>Kampaniyalar {discounts.length > 0 && <span>{discounts.length}</span>}</h2>
      {discounts.length ? <div className={`listing-grid ${styles.offers}`}>
        {discounts.map(item => <ListingCard key={item.id} listing={item}/>)}
      </div> : <div className={styles.sampleBlock}><Percent size={22}/><div><small>Nümunə kampaniya</small>
        <strong>Seçilmiş məhsullara 15% endirim</strong><p>Bu həftə sonunadək</p></div></div>}
    </section>}
    {(home || active === "posts") && (posts.length > 0 || preview) && <section className={styles.section} id="business-posts">
      <h2>Bloqlar</h2>
      {posts.length ? <div className={styles.posts}>{posts.map(post => <PostCard key={post.id} post={post}/>)}</div>
        : <div className={styles.sampleBlock}><BookOpen size={22}/><div><small>Nümunə bloq</small>
          <strong>Məhsul seçərkən nələrə diqqət etməli?</strong><p>Komandamızdan alış üçün üç məsləhət</p></div></div>}
    </section>}
    {preview && active === "branches" && <section className={styles.section} id="business-branches">
      <h2>Filiallar <span>2 nümunə</span></h2>
      <div className={styles.branches}>
        {["Mərkəz", "Sahil"].map(area => <div className={styles.sampleBlock} key={area}>
          <MapPin size={22}/><div><small>Nümunə filial</small><strong>{area} filialı</strong><p>Bazar ertəsi – şənbə · 10:00–19:00</p></div>
        </div>)}
      </div>
    </section>}
    {preview && active === "ratings" && <section className={styles.section} id="business-ratings">
      <h2>Rəylər <span>Nümunə</span></h2>
      <div className={styles.sampleBlock}><Star size={22}/><div><small>Nümunə reytinq · 4,8 / 5</small>
        <strong>Müştəri rəyi</strong><p>Sifarişimi vaxtında aldım, seçim zamanı da kömək etdilər.</p></div></div>
    </section>}
    {active === "stats" && count > 0 && <section className={styles.section} id="business-stats">
      <h2>Statistika</h2>
      <dl className={styles.stats}>
        <div><dt>Aktiv elanlar</dt><dd>{count}</dd></div>
        {views !== undefined && <div><dt>Aktiv elanlara baxışlar</dt><dd>{views.toLocaleString("az-AZ")}</dd></div>}
        {discounts.length > 0 && <div><dt>Endirimli elanlar</dt><dd>{discounts.length}</dd></div>}
      </dl>
    </section>}
  </>;
}
