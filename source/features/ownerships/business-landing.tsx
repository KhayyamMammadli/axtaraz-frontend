"use client";

import { useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { previousPage } from "@/features/listings/previous-page";
import editor from "@/components/editor-layout.module.css";
import { loginLinkClick } from "@/features/auth/login-modal-store";
import { useSession } from "@/features/auth/session";
import { businessSelectionHref, planName, type BusinessSelection } from "./business-landing-selection";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, ChevronDown, Columns3, X } from "lucide-react";
import { LoadingSpinner } from "@/components/loading-spinner";
import { featureLabel, formatAzn, type BusinessPackage } from "@/features/payments/api";
import { useBusinessPackages } from "@/features/payments/use-business-packages";
import { PackageArtwork } from "./package-artwork";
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

const steps = [
  ["Paket seçimi", "Paket"],
  ["Biznes məlumatları", "Məlumatlar"],
  ["Təsdiqə göndərmə", "Təsdiq"],
];

function Intro({ children }: { children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  return <div className={styles.intro}>
    <div className={editor.heading}>
      <Link href="/ownerships" aria-label="Geri" onNavigate={event => {
        const previous = previousPage();
        if (previous && !previous.pathname.startsWith("/ownerships/create/")) {
          event.preventDefault();
          router.back();
        }
      }}><ArrowLeft size={23}/></Link>
      <h1>Axtar.az-da öz biznes səhifənizə sahib olun</h1>
    </div>
    <div className={styles.pitch}>
      <p>Ayrıca sayt qurmağa, domen almağa ehtiyac yoxdur. Biznesinizi təqdim edin, səhifənizi öz saytınız kimi idarə edin.</p>
      <button className={styles.examplesLink} type="button" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
        Biznes səhifələrinə bax <ArrowUpRight size={17} aria-hidden="true"/>
      </button>
    </div>
    <dialog className={styles.examples} ref={dialog} aria-labelledby="business-examples-title"
      onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
      <div>
        <header>
          <h2 id="business-examples-title">Biznes səhifələri</h2>
          <button type="button" aria-label="Bağla" onClick={() => dialog.current?.close()}><X size={19}/></button>
        </header>
        {children}
        <a className={styles.directory} href="/ownerships" target="_blank" rel="noopener">
          Bütün bizneslərə bax <ArrowRight size={17} aria-hidden="true"/>
          <span className="sr-only">Yeni vərəqdə açılır</span>
        </a>
      </div>
    </dialog>
    <ol aria-label="Biznes yaratma mərhələləri">
      {steps.map(([full, short], index) => <li key={full} aria-current={index === 0 ? "step" : undefined}>
        <span>{index + 1}</span><span>{full}</span><span>{short}</span>
      </li>)}
    </ol>
  </div>;
}

// Keep the cards equally short. The comparison lists every enabled benefit from the API.
const highlights = {
  start: ["business_page", "subdomain", "support"],
  business: ["social_links", "priority_badge", "support"],
  premium: ["homepage_carousel", "category_top", "search_priority"],
};

function PackageCard({ plan, period, selected, onChoose }: {
  plan: BusinessPackage;
  period: number;
  selected: boolean;
  onChoose: () => void;
}) {
  const price = planPrice(plan, period);
  const comparison = priceComparison(plan, period);
  const tier = businessPlanLook(plan).tier;
  const features = enabledFeatures(plan);
  const limits = features.filter(feature => quotaKeys.includes(feature.key));
  const extras = features.filter(feature => !quotaKeys.includes(feature.key));
  const preferred = tier ? highlights[tier] : [];
  const benefits = [...extras.filter(item => preferred.includes(item.key)),
    ...extras.filter(item => !preferred.includes(item.key))].slice(0, 3);

  return <article className={styles.card} data-selected={selected} data-disabled={!price}>
    <div className={styles.art}><PackageArtwork tier={tier}/></div>
    <h2>
      <button type="button" aria-label={planName(plan) + " paketini seç"} aria-pressed={selected} disabled={!price} onClick={onChoose}>
        <span>{selected && <Check size={15} strokeWidth={3}/>}</span>{planName(plan)}
      </button>
    </h2>
    <div className={styles.price}>
      {price ? <><strong>{formatAzn(price)} ₼</strong> / {period} gün</> : "Bu müddət üçün mövcud deyil"}
    </div>
    {comparison && <div className={styles.savings}>
      <strong>{numberFormat.format(comparison.savings)} ₼ qənaət</strong>
      <span>30 günə {numberFormat.format(comparison.perPeriod)} ₼</span>
    </div>}
    {limits.length > 0 && <dl className={styles.limits}>
      {limits.map(feature => <div key={feature.key}>
        <dt>{feature.key === "listings" ? "Aktiv elan" : "Qalereya şəkli"}</dt>
        <dd>{feature.value}</dd>
      </div>)}
    </dl>}
    <ul>{benefits.map(feature => <li key={feature.key}><Check size={16}/>{benefitLabel(feature)}</li>)}</ul>
    {plan.notice && <p>{plan.notice}</p>}
  </article>;
}

function Comparison({ plans, chosen }: { plans: BusinessPackage[]; chosen: BusinessPackage }) {
  const [onlyDifferences, setOnlyDifferences] = useState(false);
  const columns = plans.map(plan => enabledFeatures(plan));
  const rows = new Map(columns.flat().map(feature => [feature.key, feature]));
  return <div id="package-comparison" className={styles.comparison}>
    <label><input type="checkbox" checked={onlyDifferences}
      onChange={event => setOnlyDifferences(event.target.checked)}/>Yalnız fərqləri göstər</label>
    <table aria-label="Paket imkanlarının müqayisəsi">
      <thead><tr><th scope="col">İmkanlar</th>{plans.map(plan =>
        <th key={plan.id} scope="col" data-selected={plan.id === chosen.id}>{planName(plan)}</th>)}</tr></thead>
      <tbody>{Array.from(rows.values()).map(feature => {
        if (onlyDifferences && plans.every(plan => includesBenefit(plan, feature))) return null;
        return <tr key={feature.key}>
          <th scope="row">{feature.value_type === "boolean" ? benefitLabel(feature) : feature.title}</th>
          {columns.map((features, index) => {
            const item = features.find(value => value.key === feature.key);
            return <td key={plans[index].id} data-selected={plans[index].id === chosen.id}>
              {!item ? <span aria-label="Daxil deyil">—</span> : item.value_type === "boolean"
                ? <Check size={17} aria-label="Daxildir"/> : item.value_type === "number" ? item.value : benefitLabel(item)}
            </td>;
          })}
        </tr>;
      })}</tbody>
    </table>
  </div>;
}

export function BusinessLanding({ initialPlan, initialPeriod, children }: BusinessSelection & { children: ReactNode }) {
  const { customer } = useSession();
  const { plans, loading, error, retry } = useBusinessPackages();
  const [comparing, setComparing] = useState(false);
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

  return <div className={editor.editor + " page-shell " + styles.page} data-business-editor data-business-landing>
    <Intro>{children}</Intro>
    {loading ? <LoadingSpinner label="Paketlər yüklənir"/> : error ? <p className={styles.error} role="alert">
      {error} <button type="button" onClick={retry}>Yenidən cəhd et</button>
    </p> : !chosen || !price ? <p className={styles.error} role="status">Hazırda aktiv paket yoxdur.</p> : <>
      <div className={styles.toolbar}>
        <div className={styles.periods} role="group" aria-label="Paket müddəti">
          {periods.map(value => <button type="button" key={value} aria-pressed={period === value} onClick={() => select(chosen.slug, value)}>{value} gün</button>)}
        </div>
        <button type="button" className={styles.compare} aria-expanded={comparing}
          aria-controls={comparing ? "package-comparison" : undefined} onClick={() => setComparing(!comparing)}>
          <Columns3 size={17}/>{comparing ? "Müqayisəni bağla" : "Paketləri müqayisə et"}<ChevronDown size={15}/>
        </button>
      </div>
      <div className={styles.mobilePlans} data-comparing={comparing} role="group" aria-label="Biznes paketi">
        {plans.map(item => {
          const amount = planPrice(item, period);
          return <button key={item.id} type="button" disabled={!amount} aria-pressed={item.id === chosen.id} onClick={() => select(item.slug, period)}>
            {planName(item)}<strong>{amount ? formatAzn(amount) + " ₼" : "—"}</strong>
          </button>;
        })}
      </div>
      {!comparing && <div className={styles.cards}>
        {plans.map(plan => <PackageCard key={plan.id} plan={plan} period={period}
          selected={chosen.id === plan.id} onChoose={() => select(plan.slug, period)}/>)}
      </div>}
      {comparing && <Comparison plans={plans} chosen={chosen}/>}
      <div className={styles.next}>
        <div aria-live="polite" aria-atomic="true">
          <strong>{formatAzn(price)} ₼</strong>
          <span>{planName(chosen)} · {period} gün</span>
        </div>
        <p>{customer ? "Növbəti addımda biznes məlumatlarını doldurun." : "Davam etmək üçün hesabınıza daxil olun. Seçiminiz saxlanacaq."}</p>
        <Link href={next} onClick={event => { if (!customer) loginLinkClick(event, { next }); }}>
          Davam et <ArrowRight size={18}/>
        </Link>
      </div>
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
