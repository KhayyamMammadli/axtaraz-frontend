"use client";

import { useState } from "react";
import { loginLinkClick } from "@/features/auth/login-modal-store";
import { useSession } from "@/features/auth/session";
import { businessSelectionHref, planName, type BusinessSelection } from "./business-landing-selection";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, ChevronDown } from "lucide-react";
import { LoadingSpinner } from "@/components/loading-spinner";
import { featureLabel, formatAzn, type BusinessPackage } from "@/features/payments/api";
import { useBusinessPackages } from "@/features/payments/use-business-packages";
import { BusinessPackageIcon } from "./business-package-icon";
import { businessPlanLook, enabledFeatures, includesBenefit, planPrice, priceComparison } from "./business-plans";
import styles from "./business-landing.module.css";

const faqs = [
  ["Müddətə görə qənaət necə hesablanır?", "Seçilən müddətin ümumi qiymətini eyni paketi hər 30 gündən bir yeniləməyin dəyəri ilə müqayisə edirik. Ödəniş seçdiyiniz müddət üçün birdəfəlik edilir."],
  ["Aktiv elan limiti nədir?", "Bu, biznes səhifənizdə eyni vaxtda aktiv ola bilən elanların sayıdır. Qalereya şəkilləri ayrıca hesablanır."],
  ["Paketimi necə dəyişə bilərəm?", "Şəxsi kabinetdə “Bizneslərim” bölməsindən yeni paket seçə bilərsiniz. Paket dəyişəndə əvvəlki elan limiti yeni limitə əlavə edilmir."],
  ["Subdomen nədir?", "Biznesinizin Axtar.az daxilindəki fərdi ünvanıdır. Məsələn, mağazanızın ünvanını sosial şəbəkələrdə və müştərilərinizlə paylaşa bilərsiniz."],
];

const numberFormat = new Intl.NumberFormat("az-AZ", { maximumFractionDigits: 2 });
const quotaKeys = ["listings", "gallery"];

function benefitLabel(feature: BusinessPackage["features"][number]) {
  if (feature.key === "subdomain") return "Fərdi ünvan (biznesiniz.axtar.az)";
  if (feature.key === "working_hours") return "İş qrafiki";
  return featureLabel(feature);
}

function PackageCard({ plan, plans, period, selected, onChoose, onlyDifferences }: {
  plan: BusinessPackage;
  plans: BusinessPackage[];
  period: number;
  selected: boolean;
  onChoose: () => void;
  onlyDifferences: boolean;
}) {
  const price = planPrice(plan, period);
  const comparison = priceComparison(plan, period);
  const features = enabledFeatures(plan);
  const extras = features.filter(feature =>
    !quotaKeys.includes(feature.key) && !plans.every(other => includesBenefit(other, feature)));
  const name = planName(plan);
  const limits = features.filter(feature => quotaKeys.includes(feature.key) && (!onlyDifferences || !plans.every(other => includesBenefit(other, feature))));

  return <article className={styles.card} data-selected={selected}>
    <div className={styles.planHead}>
      <span className={styles.icon}><BusinessPackageIcon tier={businessPlanLook(plan).tier} size={24}/></span>
      <h2>{name}</h2>
      {selected && <span className={styles.chosen}><Check size={14}/> Seçilib</span>}
    </div>
    <div className={styles.price}>
      {price ? <><strong>{formatAzn(price)} ₼</strong><span>/ {period} gün</span></> : <span>Bu müddət üçün mövcud deyil</span>}
    </div>
    {comparison && <div className={styles.savings}>
      <span>30 günə {numberFormat.format(comparison.perPeriod)} ₼</span>
      <strong>{numberFormat.format(comparison.savings)} ₼ qənaət</strong>
    </div>}
    {limits.length > 0 && <dl className={styles.limits}>
      {limits.map(feature => <div key={feature.key}>
        <dt>{feature.key === "listings" ? "Aktiv elan" : "Qalereya şəkli"}</dt>
        <dd>{feature.value}</dd>
      </div>)}
    </dl>}
    <ul>{extras.map(feature => <li key={feature.key}><Check size={16}/>{benefitLabel(feature)}</li>)}</ul>
    {plan.notice && <p>{plan.notice}</p>}
    <button type="button" className={styles.choose} aria-label={name + " paketini seç"} aria-pressed={selected} disabled={!price} onClick={onChoose}>
      {selected ? "Seçilmiş paket" : "Paketi seç"}
    </button>
  </article>;
}

export function BusinessLanding({ initialPlan, initialPeriod }: BusinessSelection) {
  const { customer } = useSession();
  const { plans, loading, error, retry } = useBusinessPackages();
  const [onlyDifferences, setOnlyDifferences] = useState(false);
  const [days, setDays] = useState(initialPeriod);
  const [selection, setSelection] = useState(initialPlan);
  const periods = [...new Set(plans.flatMap(plan => plan.prices.map(price => price.days)))].sort((a, b) => a - b);
  const period = periods.includes(days) ? days : periods[0];
  const available = plans.filter(item => planPrice(item, period));
  const chosen = available.find(plan => plan.slug === selection) ?? available[0];
  const price = planPrice(chosen, period);
  const next = chosen ? businessSelectionHref(chosen.slug, period, true) : "";
  function select(slug: string, duration: number) {
    const plan = plans.find(item => item.slug === slug && planPrice(item, duration))
      ?? plans.find(item => planPrice(item, duration));
    if (!plan) return;
    setSelection(plan.slug);
    setDays(duration);
    window.history.replaceState(null, "", businessSelectionHref(plan.slug, duration));
  }
  const common = plans.length ? enabledFeatures(plans[0]).filter(feature =>
    !quotaKeys.includes(feature.key) && plans.every(item => includesBenefit(item, feature))) : [];

  return <div className={styles.page} data-business-landing>
    <header className={styles.top}>
      <Link href="/" aria-label="Axtar.az ana səhifəsi"><img src="/img/logo.svg" alt="Axtar.az" width={110}/></Link>
      <Link href="/ownerships"><ArrowLeft size={16}/> Bizneslər</Link>
    </header>
    <div className={styles.intro}>
      <h1>Biznes paketləri</h1>
      <p>Elanlarınızı, iş qrafikinizi və əlaqə məlumatlarınızı bir səhifədə təqdim edin.</p>
    </div>
    {loading ? <LoadingSpinner label="Paketlər yüklənir"/> : error ? <p className={styles.error} role="alert">
      {error} <button type="button" onClick={retry}>Yenidən cəhd et</button>
    </p> : !chosen || !price ? <p className={styles.error} role="status">Hazırda aktiv paket yoxdur.</p> : <>
      <div className={styles.toolbar}>
        <div className={styles.periods} role="group" aria-label="Paket müddəti">
        {periods.map(value => <button type="button" key={value} aria-pressed={period === value} onClick={() => select(chosen.slug, value)}>{value} gün</button>)}
      </div>
        <label className={styles.compare}><input type="checkbox" checked={onlyDifferences}
          onChange={event => setOnlyDifferences(event.target.checked)}/>Yalnız fərqləri göstər</label>
      </div>
      <div className={styles.mobilePlans} role="group" aria-label="Biznes paketi">
        {plans.map(item => {
          const amount = planPrice(item, period);
          return <button key={item.id} type="button" disabled={!amount} aria-pressed={item.id === chosen.id} onClick={() => select(item.slug, period)}>
            {planName(item)}<strong>{amount ? formatAzn(amount) + " ₼" : "—"}</strong>
          </button>;
        })}
      </div>
      <div className={styles.cards}>
        {plans.map(plan => <PackageCard onlyDifferences={onlyDifferences} key={plan.id} plan={plan} plans={plans} period={period}
          selected={chosen.id === plan.id} onChoose={() => select(plan.slug, period)}/>)}
      </div>
      <div className={styles.next}>
        <div aria-live="polite" aria-atomic="true">
          <span>{planName(chosen)} · {period} gün</span>
          <strong>{formatAzn(price)} ₼</strong>
        </div>
        <Link href={next} onClick={event => { if (!customer) loginLinkClick(event, { next }); }}>
          Davam et <ArrowRight size={18}/>
        </Link>
      </div>
      <p className={styles.nextNote}>{customer ? "Növbəti addımda biznes məlumatlarını doldurun." : "Davam etmək üçün hesabınıza daxil olun. Paket seçiminiz saxlanacaq."}</p>
      {!onlyDifferences && common.length > 0 && <section className={styles.common}>
        <h2>Bütün paketlərə daxildir</h2>
        <ul>{common.map(feature => <li key={feature.key}><Check size={16}/>{benefitLabel(feature)}</li>)}</ul>
      </section>}
    </>}
    <section className={styles.faq}>
      <h2>Tez-tez verilən suallar</h2>
      {faqs.map(([question, answer]) => <details key={question}>
        <summary>{question}<ChevronDown size={18}/></summary><p>{answer}</p>
      </details>)}
      <Link href="https://axtar.az/contact">Bizimlə əlaqə <ArrowRight size={16}/></Link>
    </section>
  </div>;
}
