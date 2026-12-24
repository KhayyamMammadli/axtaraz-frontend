import { ChevronDown } from "lucide-react";
import { AdDiscount } from "./ad-discount";
import type { PackageQuote } from "./package-match";
import styles from "./package-services.module.css";

export function PackageMetrics({ plan }: { plan: PackageQuote }) {
  return <div className={styles.metrics}>
    <div><strong>{plan.ads}</strong>Elan limiti</div>
    <div><strong>{plan.credit} ₼</strong>Reklam balansı</div>
    <div><strong>{plan.adDiscount}%</strong>Reklam endirimi</div>
  </div>;
}

export function PackageContents({ plan }: { plan: PackageQuote }) {
  const saving = plan.standardPrice - plan.price;
  return <>
    <PackageMetrics plan={plan}/>
    {saving > 0 && <p className={styles.saving}>
      {plan.days} günlük paketlə <b>{saving} ₼</b> qənaət edirsiniz.
    </p>}
    <details className={styles.guide}>
      <summary>Qiymət və reklam balansı <ChevronDown size={16} aria-hidden/></summary>
      <dl className={styles.breakdown} aria-label="Qiymətin hesablanması">
        <div><dt>{plan.name} · {plan.days} gün</dt><dd>{plan.standardPrice} ₼</dd></div>
        {saving > 0 && <div><dt>Müddətə görə güzəşt</dt><dd>−{saving} ₼</dd></div>}
      </dl>
      <p><AdDiscount plan={plan}/></p>
      <p>{plan.ads} elanın hamısını ilk gün yerləşdirə bilərsiniz. Hər elan 30 gün aktiv qalır.</p>
      {plan.ids.has(54) && <p><b>{plan.staff} əməkdaş</b> öz hesabı ilə daxil ola bilər.</p>}
      {plan.ids.has(55) && <p><b>{plan.branches} filial</b> üçün ayrıca ünvan, telefon və iş saatları göstərə bilərsiniz.</p>}
    </details>
  </>;
}
