import { useState } from "react";
import { BusinessDialog } from "../ownerships/business-dialog";
import { money } from "../ownerships/owner-workspace";
import { periods, plans } from "../ownerships/package-match";
import { IncludedServices } from "../ownerships/package-services";
import { membershipSummary, type TrialMembership } from "../ownerships/trial-membership";
import { confirmChange, previewChange } from "../ownerships/trial-package-change";
import { useTrialMemberships } from "../ownerships/use-trial-memberships";
import { paymentTime } from "../payments/payment-review";
import styles from "./trial-businesses.module.css";

const timeLabel = (at: number) => paymentTime(new Date(at).toISOString());
const credit = (value: number) => money(Math.round(value * 100));

export function TrialPackageDialog({ business, now, close, done }: {
  business: TrialMembership; now: number; close: () => void; done: (message: string) => void;
}) {
  const { save } = useTrialMemberships();
  const { plan, next } = membershipSummary(business, now);
  const [tier, setTier] = useState(plans[plan.tier + 1] ? plan.tier + 1 : plan.tier - 1);
  const [defer, setDefer] = useState(false);
  const [period, setPeriod] = useState(business.term.days);
  const [error, setError] = useState("");
  const upgrade = tier > plan.tier;
  const immediate = upgrade && !defer;
  const quote = previewChange(business, {
    slug: plans[tier].slug, days: immediate ? plan.days : period, timing: immediate ? "now" : "next",
  }, now);
  if (!quote) return <BusinessDialog title="Paket dəyişib" subtitle={business.name} onClose={close}>
    <p>Pəncərəni bağlayıb cari paketi yenidən yoxlayın.</p>
  </BusinessDialog>;
  const { before, after, amount } = quote;
  const target = after.plan;
  const rows = [
    ["Müddət", before.currentDays + " gün", after.currentDays + " gün"],
    ["Qalan elan limiti", before.remaining, after.remaining],
    ["Reklam balansı", credit(before.balance), credit(after.balance)],
    ["Reklam endirimi", plan.adDiscount + "%", target.adDiscount + "%"],
  ];
  function pay() {
    if (!quote) return;
    const failure = save(rows => confirmChange(rows, quote, Date.now()),
      "Qalıq və ya müddət dəyişib. Pəncərəni bağlayıb paketi yenidən yoxlayın.");
    if (failure) return setError(failure);
    done((immediate ? target.name + " aktivləşdi." : target.name + " paketi növbəti müddət üçün seçildi.") +
      " Sınaq ödənişi · " + money(amount));
  }
  return <BusinessDialog title="Paketi dəyiş" subtitle={business.name + " · Sınaq rejimi"} onClose={close}
    footer={<div className={styles.actions}>
      <button type="button" onClick={close}>Ləğv et</button>
      <button className={styles.primary} type="button" onClick={pay} disabled={!!error}>
        Ödənişi sına · {money(amount)}
      </button>
    </div>}>
    <div className={styles.change}>
      <label>Yeni paket
        <select value={tier} onChange={e => { setTier(Number(e.target.value)); setDefer(false); }}>
          {plans.map((p,i) => <option value={i} key={p.slug} disabled={i === plan.tier || (!!next && i < plan.tier)}>
            {p.name}{i === plan.tier ? " (hazırkı)" : ""}
          </option>)}
        </select>
      </label>
      {upgrade && !next && <div role="group" aria-label="Keçid vaxtı" className={styles.timing}>
        <button type="button" aria-pressed={immediate} onClick={() => setDefer(false)}>İndi keç</button>
        <button type="button" aria-pressed={!immediate} onClick={() => setDefer(true)}>Paket bitəndə keç</button>
      </div>}
      {!immediate && <>
        {!upgrade && <p>Aşağı paket cari müddət bitəndə başlayır. O vaxta qədər {plan.name} aktiv qalır.</p>}
        <div role="group" aria-label="Yeni müddət" className={styles.terms}>
          {periods.map(days => <button key={days} type="button" aria-pressed={period === days}
            onClick={() => setPeriod(days)}>{days} gün</button>)}
        </div>
      </>}
      <div aria-live="polite">
        <table aria-label="Keçiddən əvvəl və sonra">
          <thead><tr><th scope="col">{immediate ? "İndi keçəndə" : "Yeni müddətdə"}</th>
            <th scope="col">{plan.name}</th><th scope="col">{target.name}</th></tr></thead>
          <tbody>{rows.map(([label, current, changed]) => <tr key={label}>
            <th scope="row">{label}</th><td>{current}</td><td>{changed}</td>
          </tr>)}</tbody>
        </table>
        <div className={styles.cost}>
          <strong>{immediate ? "Əlavə ödəniş" : "Yeni müddət üçün ödəniş"} <b>{money(amount)}</b></strong>
          {immediate ? <>
            <span>({target.price} ₼ − {plan.price} ₼) × {before.currentDays} / {plan.days} gün</span>
            <span>+{after.remaining - before.remaining} elan · +{money(Math.round((after.balance - before.balance) * 100))} reklam balansı</span>
          </> : <span>Başlayır · {timeLabel(before.end)}</span>}
        </div>
        <p>{immediate ? "Bitmə vaxtı dəyişmir" : "Yeni paket bitir"} · {timeLabel(after.end)}</p>
        {next && <p>Əvvəl seçdiyiniz {plans.find(p => p.slug === (next.slug ?? plan.slug))?.name} paketi həmin vaxt başlayacaq.</p>}
        {immediate ? <p>Qalan limit və balans saxlanır. Başlanmış gün tam sayılır. {plan.discount > 0 &&
          "Ödənişə müddət güzəşti tətbiq olunur. Balans artımı endirimsiz tarifdən hesablanır."}</p> :
          <p>İndi ödəyirsiniz. Yeni limit və balans keçid günü açılır. Köhnə qalıq həmin gün silinir.</p>}
      </div>
      <IncludedServices plan={target}/>
      <p>Sınaqdır. Kartdan pul tutulmur.</p>
      {error && <p role="alert">{error}</p>}
    </div>
  </BusinessDialog>;
}
