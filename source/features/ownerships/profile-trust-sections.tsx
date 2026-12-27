import { useState } from "react";
import { Star } from "lucide-react";
import { publicEndpoints } from "@/features/public-endpoints";
import type { Ownership } from "./api";
import { withPage, type PublicReview, type RatingSummary } from "./business-page-data";
import { profileTrust } from "./profile-trust";
import { ReviewComposer, Stars, type ReviewAccess } from "./review-composer";
import panel from "./review-panel.module.css";
import styles from "./business-profile.module.css";

const count = (value: number) => value.toLocaleString("az-AZ");

/** Average and distribution of the stars. The API sends them only after enough people have voted. */
export function RatingOverview({ summary }: { summary?: RatingSummary | null }) {
  if (!summary) return null;
  if (!summary.visible || summary.average == null || !summary.count) {
    return <p className={panel.empty}>Ulduz statistikası {summary.threshold} nəfər qiymət verəndən sonra görünəcək.</p>;
  }
  const total = summary.count;
  return <div className={panel.overview}>
    <div><strong>{summary.average.toLocaleString("az-AZ", { maximumFractionDigits: 1 })}<small> / 5</small></strong>
      <Stars value={Math.round(summary.average)}/><small>{count(total)} qiymət</small></div>
    {summary.stars && <ul>{[5, 4, 3, 2, 1].map(star => {
      const votes = summary.stars?.[star] ?? 0;
      return <li key={star}><span>{star}<Star size={13} fill="currentColor" aria-hidden="true"/></span>
        <i aria-hidden="true"><b style={{ width: votes / total * 100 + "%" }}/></i><small>{count(votes)}</small></li>;
    })}</ul>}
  </div>;
}

export function ProfileReviews({ business, access = "visitor" }: { business: Ownership; access?: ReviewAccess }) {
  const [more, setMore] = useState<PublicReview[]>([]);
  const [next, setNext] = useState<number | null>(business.page && business.page.reviews.length >= 10 ? 2 : null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (!business.page?.reviews_enabled) return null;
  const { reviews } = profileTrust(withPage({ ...business, page: { ...business.page, reviews: [...business.page.reviews, ...more] } }));
  async function load() {
    if (!next || busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(publicEndpoints().api + "ownerships/" + business.id + "/reviews?page=" + next, {
        headers: { Accept: "application/json" }, signal: AbortSignal.timeout(12000) });
      const payload = await response.json();
      if (!response.ok || !Array.isArray(payload.data)) throw new Error();
      setMore(current => [...current, ...payload.data]);
      setNext(next < Number(payload.meta?.last_page) ? next + 1 : null);
    } catch { setError("Rəylər yüklənmədi. Yenidən cəhd edin."); }
    finally { setBusy(false); }
  }
  return <section className={styles.section} id="business-ratings">
    <h2>Rəylər</h2>
    <div className={panel.stack}>
      <RatingOverview summary={business.page.rating_summary}/>
      <ReviewComposer id={business.id} access={access}/>
      {!reviews.length && <p className={panel.empty}>Hələ yazılı rəy yoxdur.</p>}
      {reviews.map(review => <article className={panel.review} key={review.id}>
        <header><strong>{review.author || "İstifadəçi"}</strong><Stars value={review.stars}/></header>
        {review.date && <small>{review.date}</small>}
        <p>{review.text}</p>
        {review.response && <div className={panel.reply}>
          <strong>Biznesin cavabı</strong>
          {review.response.date && <small>{review.response.date}</small>}
          <p>{review.response.text}</p>
        </div>}
      </article>)}
      {error && <small role="alert">{error}</small>}
      {next && <div className={panel.controls}><button type="button" className={panel.cancel} disabled={busy} onClick={load}>{busy ? "Yüklənir…" : "Daha çox rəy"}</button></div>}
    </div>
  </section>;
}
