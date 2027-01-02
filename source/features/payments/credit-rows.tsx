import { formatAzn } from "./api";
import type { AdCredit } from "./ad-credit";
import styles from "./payment-flow.module.css";

export function CreditRows({ credit, saving = 0 }: { credit?: AdCredit; saving?: number }) {
  if (!credit) return null;
  const money = (value: number) => formatAzn((value / 100).toFixed(2)) + " AZN";
  return <>
    <div><dt>Reklam tarifi</dt><dd>{money(credit.tariff)}</dd></div>
    {credit.discount > saving && <div><dt>Ümumi endirim</dt><dd className={styles.discount}>−{money(credit.discount - saving)}</dd></div>}
    <div><dt>Reklam balansından</dt><dd>{money(credit.debit)}</dd></div>
    <div><dt>Qalan reklam balansı</dt><dd>{money(credit.remaining)}</dd></div>
  </>;
}
