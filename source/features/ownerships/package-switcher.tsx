import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import { packageQuotes, periods, type PackageQuote } from "./package-match";
import styles from "./package-switcher.module.css";

type Selection = {
  plan: PackageQuote;
  select: (plan: PackageQuote) => void;
};

type ChoicesProps = Selection & {
  quotes?: readonly PackageQuote[];
  comparison?: ReactNode;
};

function PeriodButtons({ plan, select }: Selection) {
  return <div className={styles.group}>
    <span className={styles.caption}>Müddət (gün)</span>
    <div className={styles.periods} role="group" aria-label="Paket müddəti">
      {periods.map(days => <button type="button" key={days} aria-label={days + " gün"} aria-pressed={plan.days === days}
        onClick={() => select(packageQuotes(days)[plan.tier])}>{days}</button>)}
    </div>
  </div>;
}

export function PackagePeriod(props: Selection) {
  return <div className={styles.picker}><PeriodButtons {...props}/></div>;
}

export function PackageChoices({ plan, select, quotes = packageQuotes(plan.days), comparison }: ChoicesProps) {
  return <div className={styles.picker}>
    <div className={styles.controls}>
      <PeriodButtons plan={plan} select={select}/>
      <div className={styles.group}>
        <div className={styles.caption}>Paket{comparison}</div>
        <div className={styles.options} role="group" aria-label="Biznes paketi">
          {quotes.map(item => <button type="button" key={item.slug}
            aria-pressed={item.slug === plan.slug} onClick={() => select(item)}>
            <span>{item.name}</span><strong>{item.price} ₼</strong>
          </button>)}
        </div>
      </div>
    </div>
  </div>;
}

export function PackageSwitcher(props: Selection) {
  return <details className={styles.switcher}>
    <summary>Paketi dəyiş <ChevronDown size={16} aria-hidden/></summary>
    <PackageChoices {...props}/>
    <small>Məlumatlarınız saxlanır. Paketə daxil olmayan bölmələr gizlənir.</small>
  </details>;
}
