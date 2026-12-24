import { ArrowUpRight, MapPin, Star } from "lucide-react";
import type { profileTrust } from "./profile-trust";
import { ReviewDraft } from "./review-draft";
import panel from "./review-panel.module.css";
import styles from "./business-profile.module.css";

import { ReviewComposer, type ReviewAccess } from "./review-composer";

type Props = {
  active: string;
  preview: boolean;
  reviewAccess?: ReviewAccess;
  trust: ReturnType<typeof profileTrust>;
};

export function ProfileTrustSections({ active, preview, reviewAccess = "visitor", trust: { id, locations, rating, reviews, permissions } }: Props) {
  return <>
    {active === "branches" && !preview && locations.length > 0 && <section className={styles.section} id="business-branches">
      <h2>Filiallar <span>{locations.length}</span></h2>
      <div className={styles.branches}>
        {locations.map(branch => <a key={branch.id} className={styles.fact} href={branch.directions} target="_blank" rel="noopener noreferrer">
          <MapPin size={18} aria-hidden="true"/>
          <span>{branch.title}<strong>{branch.address}</strong>Marşrut <ArrowUpRight size={14} aria-hidden="true"/></span>
        </a>)}
      </div>
    </section>}
    {active === "ratings" && !preview && (rating || id !== undefined) &&
      <section key={id} className={styles.section} id="business-ratings">
        <h2>Rəylər {rating && <span>{rating.count}</span>}</h2>
        <div className={panel.stack}>
          {rating && <div className={styles.detailBlock}><Star size={22} aria-hidden="true"/><div>
            <small>Təsdiqlənmiş müştərilərin orta qiyməti</small>
            <strong>{rating.average.toLocaleString("az-AZ", { maximumFractionDigits: 1 })} / 5</strong>
          </div></div>}
          {!reviews.length && !rating && <p className={panel.empty}>Hələ rəy yazılmayıb.</p>}
          {id !== undefined && <ReviewComposer id={id} access={reviewAccess} denied={permissions.reviewDenied}/>}
          {reviews.map(review => <article className={panel.review} key={review.id}>
            <header>
              <strong>{review.author || "Təsdiqlənmiş müştəri"}</strong>
              <span className={panel.stars} role="img" aria-label={review.stars + " / 5"}>
                {[1, 2, 3, 4, 5].map(index => <Star key={index} size={16}
                  fill={index <= review.stars ? "currentColor" : "none"} aria-hidden="true"/>)}
              </span>
            </header>
            <small>{["Təsdiqlənmiş rəy", review.service, review.date].filter(Boolean).join(" · ")}</small>
            <p>{review.text}</p>
            {review.response && <div className={panel.reply}>
              <strong>Biznesin cavabı</strong>
              {review.response.date && <small>{review.response.date}</small>}
              <p>{review.response.text}</p>
            </div>}
            {!review.response && permissions.canRespond && id && <ReviewDraft kind="response" businessId={id} reviewId={review.id}/>}
            {permissions.canReport && id && <ReviewDraft kind="report" businessId={id} reviewId={review.id}/>}
          </article>)}
        </div>
      </section>}
    {preview && active === "branches" && <section className={styles.section} id="business-branches">
      <h2>Filiallar <span>2 nümunə</span></h2>
      <div className={styles.branches}>
        {["Mərkəz", "Sahil"].map(area => <div className={styles.detailBlock} key={area}>
          <MapPin size={22}/><div><small>Nümunə filial · marşrut əlçatan deyil</small><strong>{area} filialı</strong><p>Bazar ertəsi – şənbə · 10:00–19:00</p></div>
        </div>)}
      </div>
    </section>}
    {preview && active === "ratings" && <section className={styles.section} id="business-ratings">
      <h2>Rəylər <span>Nümunə</span></h2>
      <div className={styles.detailBlock}><Star size={22}/><div><small>Nümunə reytinq · 4,8 / 5</small>
        <strong>Nümunə rəy</strong><p>Sifarişimi vaxtında aldım, seçim zamanı da kömək etdilər.</p></div></div>
    </section>}
  </>;
}
