import { useState } from "react";
import type { PackageQuote } from "./package-match";
import { listingWindow } from "./listing-window";
import styles from "./business-landing.module.css";

export function ListingQuota({ plan }: { plan: PackageQuote }) {
  const [count, setCount] = useState(String(plan.ads));
  const [day, setDay] = useState("1");
  const batch = listingWindow(plan, Number(day), Number(count));
  return <details className={styles.balance} data-listing-quota>
    <summary>Elan limiti · {plan.name} · {plan.ads} elan / {plan.days} gün</summary>
    <p>{plan.ads} elanın hamısını ilk gündən və ya hissə-hissə yerləşdirə bilərsiniz.
      Hər elan dərc olunduğu andan 30 gün aktiv qalır. Paket yenilənməsə, müddəti bitən anda kartdan biznesin adı və profil keçidi silinir. Elan adi qaydada görünməyə davam edir.</p>
    <div className={styles.quotaFields}>
      <label>Dərc günü (1–{plan.days})
        <input inputMode="numeric" value={day} onChange={e => setDay(e.target.value.replace(/\D/g, ""))}/>
      </label>
      <label>Elan sayı
        <input inputMode="numeric" value={count} onChange={e => setCount(e.target.value.replace(/\D/g, ""))}/>
      </label>
    </div>
    <div role="status" aria-atomic="true">
      {batch ? <dl>
        <div><dt>İstifadə olunan limit</dt><dd>{count} elan</dd></div>
        <div><dt>Qalan limit</dt><dd>{batch.remaining} elan</dd></div>
        <div><dt>Elanların aktiv olduğu günlər</dt><dd>{batch.firstDay}–{batch.lastDay} ({batch.duration} gün)</dd></div>
        <div><dt>Biznes adı ilə</dt><dd>{batch.firstDay === batch.brandedThrough ? batch.firstDay : batch.firstDay + "–" + batch.brandedThrough}</dd></div>
        {batch.brandedThrough < batch.lastDay && <div><dt>Biznes adı olmadan</dt><dd>{batch.brandedThrough + 1}–{batch.lastDay}</dd></div>}
      </dl> : <p>{Number(day) < 1 || Number(day) > plan.days
        ? "Dərc gününü 1–" + plan.days + " aralığında seçin."
        : "Elan sayını 1–" + plan.ads + " aralığında daxil edin."}</p>}
    </div>
    <small>Nümunədə elan seçilən günün əvvəlində dərc olunur. Günlər paketin başladığı gündən sayılır. Elanın müddəti bitəndə limit bərpa olunmur.</small>
  </details>;
}
