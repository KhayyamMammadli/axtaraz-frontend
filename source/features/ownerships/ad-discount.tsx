import { useEffect, useState } from "react";
import { loadAnnouncementServices, type AnnouncementService } from "../payments/api";
import type { PackageQuote } from "./package-match";
import { advertisingEstimate } from "./package-pricing";
import { trialBumpPrice } from "./trial-ads";
import styles from "./business-landing.module.css";

export const adServices = "«İrəli çək», Təcili, VIP və Premium";
export const examplePrice = 10;

export function manat(amount: number) {
  return amount.toFixed(2).replace(".", ",") + " ₼";
}

// An illustrative base price keeps all six packages comparable when rates change.
export function vipExample(discount: number) {
  const { discounted } = advertisingEstimate(0, examplePrice, discount);
  return { price: manat(discounted), saving: manat(examplePrice - discounted) };
}

export function AdCredit({ plan }: { plan: PackageQuote }) {
  return <>
    {plan.days} gün üçün <b>{plan.price} ₼</b> ödəyirsiniz. Paket aktivləşəndə reklam balansınıza <b>{plan.credit} ₼</b> köçür.
    {plan.credit > plan.price && " Müddət endirimi reklam balansını azaltmır."}
  </>;
}

export function AdDiscount({ plan }: { plan: PackageQuote }) {
  return <>
    <AdCredit plan={plan}/>{" "}
    İlk gündən {adServices} üçün <b>{plan.adDiscount}% endirim</b> alırsınız.{" "}
    <b>Nümunə</b> · VIP {examplePrice} ₼ olsa, balansdan <b>{vipExample(plan.adDiscount).price}</b> çıxılır.
  </>;
}

const examples = [
  { type: "urgent", label: "Təcili", days: 3 },
  { type: "vip", label: "VIP", days: 7 },
  { type: "premium", label: "Premium", days: 15 },
] as const;

export function AdRateExamples({ discount }: { discount: number }) {
  const [services, setServices] = useState<AnnouncementService[]>();
  useEffect(() => {
    const controller = new AbortController();
    loadAnnouncementServices(controller.signal)
      .then(data => { if (!controller.signal.aborted) setServices(data); })
      .catch(() => { if (!controller.signal.aborted) setServices([]); });
    return () => controller.abort();
  }, []);

  if (!services) return <p role="status">Reklam tarifləri yüklənir…</p>;
  const rows = examples.flatMap(({ type, label, days }) => {
    const options = services.find(service => service.type === type)?.options.filter(option =>
      Number.isSafeInteger(option.amount) && option.amount > 0 && Number.isInteger(option.days) && option.days > 0);
    const rate = options?.find(option => option.days === days) ?? options?.[0];
    if (!rate) return [];
    const base = rate.amount / 100;
    const { discounted } = advertisingEstimate(0, base, discount);
    return [<tr key={type}>
      <th scope="row">{label}<small>{rate.days} gün</small></th>
      <td>{manat(base)}</td><td><b>{manat(discounted)}</b></td><td>{manat(base - discounted)}</td>
    </tr>];
  });
  const price = trialBumpPrice / 100;
  const { discounted } = advertisingEstimate(0, price, discount);
  return <>
    <table className={styles.rates} aria-label="Elan reklamı üçün qiymət nümunələri">
    <caption>Reklam qiymətlərinə nümunələr</caption>
    <thead><tr><th scope="col">Xidmət</th><th scope="col">Adi qiymət</th><th scope="col">Sizə</th><th scope="col">Qənaət</th></tr></thead>
    <tbody>
      <tr><th scope="row">İrəli çək<small>1 dəfə · sınaq</small></th>
        <td>{manat(price)}</td><td><b>{manat(discounted)}</b></td><td>{manat(price - discounted)}</td></tr>
      {rows}
    </tbody>
    </table>
    {rows.length < examples.length && <p>Bəzi reklam qiymətlərini öyrənmək mümkün olmadı. İstədiyiniz məbləği yuxarıda yoxlaya bilərsiniz.</p>}
    <p>«İrəli çək» elanı öz bölməsində və «Son elanlar»da bir dəfə yuxarı qaldırır. Yeni elanlar gəldikcə elanınız aşağı düşür. Bu xidmətin qiyməti sınaq üçündür.</p>
  </>;
}
