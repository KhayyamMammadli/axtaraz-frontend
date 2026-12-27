"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, ChevronDown, Columns3 } from "lucide-react";
import { ContactDetails, SiteSocialLinks } from "@/components/site-contact-details";
import { LoadingSpinner } from "@/components/loading-spinner";
import editor from "@/components/editor-layout.module.css";
import { previousPage } from "@/features/listings/previous-page";
import { useBusinessPackages } from "@/features/payments/use-business-packages";
import { BusinessDialog } from "./business-dialog";
import { businessSelectionHref, type BusinessSelection } from "./business-landing-selection";
import { PackageArtwork } from "./package-artwork";
import { PackageChoices } from "./package-switcher";
import { PackageComparison } from "./package-comparison";
import { capacityLabels, manat, packagePeriods, packageQuotes } from "./package-match";
import { PackageServices } from "./package-services";
import styles from "./business-landing.module.css";

const faqs = [
  ["Paketdəki xidmətləri dəyişə bilərəm?", "Hər paketin tərkibi sabitdir. Başqa imkanlar lazımdırsa, paketləri müqayisə edib uyğun olanı seçin."],
  ["Filial nədir?", "Filial eyni biznesin ayrıca ünvanı, iş saatları və telefon nömrəsi olan məntəqəsidir. Paketdən asılı olaraq bir neçə filial göstərə bilərsiniz."],
  ["Yazdığım məlumatlar nə vaxt görünür?", "Yeni biznes yoxlanandan sonra açılır. Sonra əlavə etdiyiniz suallar, sertifikatlar, komanda, filiallar və digər bölmələr də yoxlanandan sonra görünür. O vaxtadək səhifədə əvvəlki məlumat qalır."],
  ["Ulduzların orta qiyməti niyə dərhal görünmür?", "Hər qeydiyyatlı istifadəçi bir biznesə bir dəfə ulduz verə bilər. Orta qiymət ilk 50 səsdən sonra göstərilir."],
  ["Paketi uzun müddətə alsam, nə qədər qənaət edərəm?", "Seçilən müddətin ümumi qiymətini eyni paketi hər 30 gündən bir yeniləməyin dəyəri ilə müqayisə edirik. Ödəniş seçdiyiniz müddət üçün birdəfəlik edilir."],
  ["Paketimi necə dəyişə bilərəm?", "«Bizneslərim» bölməsində «Paketi dəyiş» seçin. Eyni paketi alsanız, müddət cari paketin sonuna əlavə olunur. Başqa paket seçsəniz, onun tam qiyməti ödənilir və yeni paket dərhal başlayır."],
  ["Paket bitəndə məlumatlarım silinir?", "Xeyr. Paketə daxil olan bölmələr səhifədə gizlənir, yazdıqlarınız isə saxlanır. Paketi yeniləyəndə yenidən görünür."],
  ["Qısa ünvanı necə alım?", "Premium və Enterprise paketlərində yalnız adı yazın. Məsələn, «bagmarket» yazsanız, bagmarket.axtar.az yoxlanır. Biznes təsdiqlənəndən sonra ünvan işləyir."],
];

const steps = [
  ["Paket seçimi", "Paket"],
  ["Biznes məlumatları", "Məlumatlar"],
  ["Ödəniş və təsdiq", "Ödəniş"],
];

function SupportContact() {
  const [open, setOpen] = useState(false);
  return <>
    <button type="button" className={styles.contactButton} aria-haspopup="dialog" onClick={() => setOpen(true)}>
      Bizimlə əlaqə <ArrowRight size={16} aria-hidden="true"/>
    </button>
    {open && <BusinessDialog title="Bizimlə əlaqə" subtitle="Axtar.az" onClose={() => setOpen(false)}>
      <div className={styles.contactPanel}>
        <ContactDetails />
        <SiteSocialLinks />
      </div>
    </BusinessDialog>}
  </>;
}

function Intro() {
  const router = useRouter();
  return <div className={styles.intro}>
    <div className={styles.nav}>
      <Link prefetch={false} className={styles.back} href="/ownerships" aria-label="Geri" onNavigate={event => {
        const previous = previousPage();
        if (previous && !previous.pathname.startsWith("/ownerships/create")) {
          event.preventDefault();
          router.back();
        }
      }}><ArrowLeft size={19}/></Link>
      <Link prefetch={false} className={styles.wordmark} href="/" aria-label="Ana səhifə"><img src="/img/logo.svg" alt="Axtar.az" width={100} height={24}/></Link>
      <ol aria-label="Biznes yaratma mərhələləri">
        {steps.map(([full, short], index) => <li key={full} aria-current={index === 0 ? "step" : undefined}>
          <span>{index + 1}</span><span>{full}</span><span>{short}</span>
        </li>)}
      </ol>
    </div>
    <h1>Biznes səhifənizi yaradın</h1>
    <p>Ayrıca sayt qurmadan, domen almadan səhifənizi öz saytınız kimi idarə edin.</p>
  </div>;
}

export function BusinessLanding({ initialPlan, initialPeriod, initialComparing = false }: BusinessSelection & { initialComparing?: boolean }) {
  const router = useRouter();
  const packages = useBusinessPackages();
  const [comparing, setComparing] = useState(initialComparing);
  const [period, setPeriod] = useState(initialPeriod);
  const [selection, setSelection] = useState(initialPlan);
  const [servicesOpen, setServicesOpen] = useState(false);
  const periods = packagePeriods(packages.plans);
  const days = periods.includes(period) ? period : periods[0] ?? period;
  const quotes = packageQuotes(packages.plans, days);
  const chosen = quotes.find(plan => plan.slug === selection) ?? quotes[0];

  function select(slug: string, days: number, compare = comparing) {
    setSelection(slug);
    setPeriod(days);
    setComparing(compare);
    window.history.replaceState(null, "", businessSelectionHref(slug, days) + (compare ? "&compare=1" : ""));
  }
  const start = () => router.push(businessSelectionHref(chosen.slug, days, true));

  return <div className={editor.editor + " page-shell " + styles.page} data-business-editor data-business-landing>
    <Intro/>
    {packages.loading ? <LoadingSpinner label="Paketlər yüklənir" size="page"/> : !chosen ? <p role="alert">
      {packages.error || "Hazırda paket yoxdur."} <button type="button" onClick={packages.retry}>Yenidən cəhd et</button>
    </p> : <>
      <div className={styles.actions}>
        <button type="button" className={styles.start} onClick={start}>Yeni biznes yerləşdir <ArrowRight size={16} aria-hidden/></button>
        <Link prefetch={false} href="/account/businesses">Bizneslərim</Link>
      </div>
      <div className={styles.toolbar}>
        <PackageChoices plan={chosen} quotes={quotes} select={plan => select(plan.slug, days)}
          days={days} periods={periods} onDays={next => select(chosen.slug, next)}
          comparison={<button type="button" className={styles.compare} aria-expanded={comparing}
            aria-controls={comparing ? "package-comparison" : undefined} onClick={() => select(chosen.slug, days, !comparing)}>
            <Columns3 size={16} aria-hidden/>{comparing ? "Müqayisəni bağla" : "Paketləri müqayisə et"}<ChevronDown size={15} aria-hidden/>
          </button>}/>
      </div>
      {comparing ? <PackageComparison quotes={quotes} selected={chosen} onSelect={plan => select(plan.slug, days)}/> : <div className={styles.cards}>
        {quotes.map(plan => {
          const selected = plan.slug === chosen.slug;
          return <article key={plan.slug} className={styles.card} data-selected={selected}>
            <div className={styles.art}><PackageArtwork tier={plan.slug}/></div>
            <h2><button type="button" aria-label={plan.name + " paketini seç"} aria-pressed={selected} onClick={() => select(plan.slug, days)}>
              <span>{selected && <Check size={15} strokeWidth={3}/>}</span>{plan.name}
            </button></h2>
            <div className={styles.price}><strong>{manat(plan.price)}</strong> / {days} gün{plan.discount > 0 && <small>−{plan.discount}%</small>}</div>
            <h3>{plan.headline}</h3>
            <ul className={styles.points}>
              {plan.highlights.map(point => <li key={point.text}><Check size={14} aria-hidden/>{point.text}</li>)}
            </ul>
            <div className={styles.meta}>
              <strong>{plan.count} xidmət · {plan.ids.size} funksiya</strong>
              <span>{capacityLabels(plan).join(" · ")}</span>
            </div>
            <button className={styles.details} type="button" aria-haspopup="dialog" onClick={() => {
              select(plan.slug, days); setServicesOpen(true);
            }}>Xidmətlər və qiymət <ArrowRight size={15}/></button>
          </article>;
        })}
      </div>}
      <div className={styles.next}>
        <div aria-live="polite"><strong>{manat(chosen.price)}</strong><span>{chosen.name} · {days} gün</span></div>
        <p>Məlumatları doldurandan sonra ödəniş edirsiniz</p>
        <button type="button" onClick={start}>Davam et <ArrowRight size={16}/></button>
      </div>
      {servicesOpen && <PackageServices plan={chosen} lower={quotes[chosen.tier - 1]} periods={periods}
        onDays={next => select(chosen.slug, next)} onStart={start} onClose={() => setServicesOpen(false)}/>}
    </>}
    <section className={styles.faq}>
      <h2>Tez-tez verilən suallar</h2>
      {faqs.map(([question, answer]) => <details key={question}>
        <summary>{question}<ChevronDown size={18}/></summary><p>{answer}</p>
      </details>)}
      <div className={styles.footerLinks}>
        <Link prefetch={false} href="/ownerships">Bütün bizneslərə bax <ArrowRight size={16}/></Link>
        <SupportContact />
      </div>
    </section>
  </div>;
}
