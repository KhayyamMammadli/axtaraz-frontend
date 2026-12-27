import { ChevronDown } from "lucide-react";
import { manat, type PackageQuote } from "./package-match";
import styles from "./package-services.module.css";

export function PackageMetrics({ plan }: { plan: PackageQuote }) {
  return <div className={styles.metrics}>
    <div><strong>{plan.ads || "—"}</strong>Elan limiti</div>
    <div><strong>{plan.gallery || "—"}</strong>Qalereya şəkli</div>
    <div><strong>{plan.branches || "—"}</strong>Filial</div>
  </div>;
}

export function PackageContents({ plan }: { plan: PackageQuote }) {
  const saving = Math.round((plan.standardPrice - plan.price) * 100) / 100;
  return <>
    <PackageMetrics plan={plan}/>
    {saving > 0 && <>
      <p className={styles.saving}>
        {plan.days} günlük paketlə <b>{manat(saving)}</b> qənaət edirsiniz.
      </p>
      <details className={styles.guide}>
        <summary>Qiymətin hesablanması <ChevronDown size={16} aria-hidden/></summary>
        <dl className={styles.breakdown} aria-label="Qiymətin hesablanması">
          <div><dt>{plan.name} · hər 30 gündən bir yeniləsəniz</dt><dd>{manat(plan.standardPrice)}</dd></div>
          <div><dt>Müddətə görə güzəşt</dt><dd>−{manat(saving)}</dd></div>
        </dl>
      </details>
    </>}
    {plan.notice && <p>{plan.notice}</p>}
  </>;
}
