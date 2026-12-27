import type { ReactNode } from "react";
import { manat, type PackageQuote } from "./package-match";
import styles from "./package-switcher.module.css";

type PeriodProps = { days: number; periods: number[]; onDays: (days: number) => void };

export function PackagePeriod({ days, periods, onDays }: PeriodProps) {
  return <div className={styles.group}>
    <span className={styles.caption}>Müddət (gün)</span>
    <div className={styles.periods} role="group" aria-label="Paket müddəti">
      {periods.map(option => <button type="button" key={option} aria-label={option + " gün"} aria-pressed={days === option}
        onClick={() => onDays(option)}>{option}</button>)}
    </div>
  </div>;
}

export function PackageChoices({ plan, quotes, select, comparison, ...period }: PeriodProps & {
  plan: PackageQuote; quotes: readonly PackageQuote[]; select: (plan: PackageQuote) => void; comparison?: ReactNode;
}) {
  return <div className={styles.picker}>
    <div className={styles.controls}>
      <PackagePeriod {...period}/>
      <div className={styles.group}>
        <div className={styles.caption}>Paket{comparison}</div>
        <div className={styles.options} role="group" aria-label="Biznes paketi">
          {quotes.map(item => <button type="button" key={item.slug}
            aria-pressed={item.slug === plan.slug} onClick={() => select(item)}>
            <span>{item.name}</span><strong>{manat(item.price)}</strong>
          </button>)}
        </div>
      </div>
    </div>
  </div>;
}
