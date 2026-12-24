"use client";

import { ContactDetails, SiteSocialLinks } from "@/components/site-contact-details";
import { BusinessDialog } from "./business-dialog";
import { useEffect, useEffectEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { previousPage } from "@/features/listings/previous-page";
import editor from "@/components/editor-layout.module.css";
import { businessSelectionHref, presentationHref, type BusinessSelection } from "./business-landing-selection";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, ChevronDown, Columns3 } from "lucide-react";
import { useTrialMemberships } from "./use-trial-memberships";
import { useTrial } from "./package-trial";
import { capacityLabels, advertisingEstimate } from "./package-pricing";
import { AdCredit, AdRateExamples, adServices, examplePrice, manat, vipExample } from "./ad-discount";
import { BusinessDrafts } from "./business-drafts";
import { PackageChoices } from "./package-switcher";
import { PackageArtwork } from "./package-artwork";
import styles from "./business-landing.module.css";

import { periods, packageQuotes, type PackageQuote } from "./package-match";
import { PackageComparison } from "./package-comparison";
import { PackageServices } from "./package-services";
import { offerHref, trialOffer } from "./package-draft";
import { ListingQuota } from "./listing-quota";

const faqs = [
  ["Paketdəki xidmətləri dəyişə bilərəm?", "Hər paketin tərkibi sabitdir. Başqa imkanlar lazımdırsa, paketləri müqayisə edib uyğun olanı seçin. Məlumatlarınız qaralamada qalacaq."],
  ["Əməkdaş hesabı və filial nədir?", "Əməkdaş hesabı biznes səhifəsini idarə etmək üçün ayrıca girişdir. Əməkdaşların adları yalnız onları «Komandamız» bölməsində təqdim etsəniz görünür. Filial eyni biznesin ayrıca ünvanı, iş saatları və əlaqə nömrəsi olan məntəqəsidir."],
  ["Reklam balansı necə işləyir?", "Paketi uzun müddətə alanda daha az ödəyirsiniz. Reklam balansınız isə paketin tam qiyməti qədər olur. «İrəli çək», Təcili, VIP və Premium üçün ilk gündən endirimli qiymət hesablanır. Balans çatmasa, yalnız çatışmayan məbləği ödəyirsiniz. Endirim paket bitənədək qalır. Balansı nağdlaşdırmaq olmur."],
  ["Elanın müddəti paketdən asılıdır?", "Hər elan dərc olunduğu andan 30 gün aktiv qalır. Paket yenilənməsə, bitdiyi andan elan biznes adı və profil keçidi olmadan göstərilir. Satıcı ilə əlaqə saxlanılır."],
  ["Paketi uzun müddətə alsam, nə qədər qənaət edərəm?", "Seçilən müddətin ümumi qiymətini eyni paketi hər 30 gündən bir yeniləməyin dəyəri ilə müqayisə edirik. Ödəniş seçdiyiniz müddət üçün birdəfəlik edilir."],
  ["Elan limiti nədir?", "Bu, bütün paket müddətində yerləşdirə biləcəyiniz elanların ümumi sayıdır. Məsələn, 60 günlük Start paketində 60 elanın hamısını ilk gün yerləşdirə bilərsiniz. 31-ci gün limit yenilənmir."],
  ["Paketi vaxtından əvvəl yeniləsəm, qalan günlər itir?", "Xeyr. Yeni müddət cari paket bitən anda başlayır. Yeni elan limiti və reklam balansı da həmin vaxt açılır. İstifadə olunmamış limit və reklam balansı növbəti müddətə keçmir."],
  ["Paketimi necə dəyişə bilərəm?", "«Bizneslərim»də «Paketi dəyiş» seçin. Sınaq rejimində daha yüksək paketə indi keçsəniz, yalnız qalan günlərin qiymət fərqini ödəyirsiniz. Qalan elan limitiniz və reklam balansınız artır. Bitmə vaxtı dəyişmir. Daha aşağı paket cari müddət bitəndə başlayır."],
  ["Qısa ünvanı necə alım?", "Premium və Enterprise paketlərində yalnız adı yazın. Məsələn, «bagmarket» yazsanız, bagmarket.axtar.az yoxlanır. Ünvan təsdiqdən sonra aktivləşir."],
];

const steps = [
  ["Paket seçimi", "Paket"],
  ["Biznes məlumatları", "Məlumatlar"],
  ["Təsdiq və ödəniş", "Təsdiq"],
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
      <Link className={styles.back} href="/ownerships" aria-label="Geri" onNavigate={event => {
        const previous = previousPage();
        if (previous && !previous.pathname.startsWith("/ownerships/create")) {
          event.preventDefault();
          router.back();
        }
      }}><ArrowLeft size={19}/></Link>
      <Link className={styles.wordmark} href="/" aria-label="Ana səhifə"><img src="/img/logo.svg" alt="Axtar.az" width={100} height={24}/></Link>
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

function AdBalance({plan}: {plan: PackageQuote}) {
  const [spend, setSpend] = useState(String(examplePrice));
  const [open, setOpen] = useState(false);
  const amount = Number(spend.replace(",", "."));
  const { discounted, debit, remaining, payable } = advertisingEstimate(plan.credit, amount, plan.adDiscount);
  return <details className={styles.balance} onToggle={e => setOpen(e.currentTarget.open)}>
    <summary>Reklam balansı necə işləyir? <span>{plan.name} · {plan.credit} ₼</span></summary>
    <p><AdCredit plan={plan}/></p>
    <p>Bu balansla {adServices} xidmətlərini ala bilərsiniz.
      İlk gündən <b>{plan.adDiscount}% endirim</b> alırsınız. Balans çatmasa, yalnız fərqi ödəyirsiniz.
      Paket aktiv olduqca endirim qüvvədə qalır.</p>
    <small>Balans yalnız reklam üçündür. Qalıq nağdlaşdırılmır və növbəti müddətə keçmir.</small>
    <h3>Hesablama nümunəsi</h3>
    <p>Məbləği dəyişib endirimi yoxlayın. Real balansınız dəyişmir.</p>
    <label>Reklamın endirimsiz qiyməti (₼)
      <input type="text" inputMode="decimal" value={spend} onChange={e => {
        const value = e.target.value;
        if (/^(?:\d{1,7}(?:[.,]\d{0,2})?)?$/.test(value)) setSpend(value);
      }}/>
    </label>
    {amount > 0 && <dl role="status" aria-live="polite" aria-atomic="true">
      <div><dt>İlkin balans</dt><dd>{manat(plan.credit)}</dd></div>
      <div><dt>Qənaət ({plan.adDiscount}%)</dt><dd>{manat(amount - discounted)}</dd></div>
      <div><dt>Endirimli qiymət</dt><dd>{manat(discounted)}</dd></div>
      <div><dt>Balansdan çıxılır</dt><dd>{manat(debit)}</dd></div>
      <div><dt>Qalan balans</dt><dd>{manat(remaining)}</dd></div>
      <div><dt>Əlavə ödəniş</dt><dd>{manat(payable)}</dd></div>
    </dl>}
    {open && <AdRateExamples discount={plan.adDiscount}/>}
  </details>;
}

export function BusinessLanding({ initialPlan, initialPeriod, initialComparing = false }: BusinessSelection & { initialComparing?: boolean }) {
  const router = useRouter();
  const [comparing, setComparing] = useState(initialComparing);
  const [days, setDays] = useState(periods.includes(initialPeriod) ? initialPeriod : 30);
  const [selection, setSelection] = useState(initialPlan);
  const quotes = packageQuotes(days);
  const { trial, choice, returnChoice, status } = useTrial();
  const memberships = useTrialMemberships();
  const ready = status !== "loading";
  const [servicesOpen, setServicesOpen] = useState(false);
  const chosen = quotes.find(p => p.slug === selection) ?? quotes[0];
  function previewBusiness(plan: PackageQuote) {
    select(plan.slug, days);
    router.push(offerHref(plan.slug, days) + "&preview=1");
  }
  const current = { initialPlan: chosen.slug, initialPeriod: days, comparing, offer: trialOffer };
  const next = offerHref(chosen.slug, days);
  function startBusiness() {
    router.push(trial || status === "error" ? next + "&draft=" + crypto.randomUUID() : next);
  }

  // A fresh link wins over an old draft. On Back use the selection just edited.
  const restoreSelection = useEffectEvent(() => {
    const { searchParams, hash } = new URL(window.location.href);
    const explicit = ["package", "period", "offer"].some(key => searchParams.has(key));
    const changed = returnChoice?.current;
    const saved = changed ?? (explicit ? undefined : choice);
    if (saved?.offer) {
      setSelection(saved.initialPlan);
      setDays(saved.initialPeriod);
      if (changed && returnChoice) {
        returnChoice.current = undefined;
        window.history.replaceState(null, "", presentationHref({ ...changed, comparing }));
      }
    }
    // Old bookmarks used a dialog at #sina.
    if (hash === "#sina") {
      router.replace(saved ? businessSelectionHref(saved.initialPlan, saved.initialPeriod, true) + "&offer=" + saved.offer : next);
    }
  });
  useEffect(() => { if (ready) restoreSelection(); }, [ready]);

  function select(slug: string, period: number, compare = false) {
    setSelection(slug);
    setDays(period);
    setComparing(compare);
    window.history.replaceState(null, "", presentationHref({ ...current, initialPlan: slug, initialPeriod: period, comparing: compare }));
  }

  return <div className={editor.editor + " page-shell " + styles.page} data-business-editor data-business-landing>
    <Intro/>
    <div className={styles.actions}>
      <button type="button" className={styles.start} disabled={!ready} onClick={startBusiness}>
        Yeni biznes yerləşdir <ArrowRight size={16} aria-hidden/>
      </button>
      <BusinessDrafts fallback={chosen}/>
      {!!memberships.rows.length && <Link href={memberships.href}>Bizneslərim</Link>}
    </div>
    <div className={styles.toolbar}>
      <PackageChoices plan={chosen} quotes={quotes} select={plan => select(plan.slug, plan.days, comparing)}
        comparison={<button type="button" className={styles.compare} aria-expanded={comparing}
          aria-controls={comparing ? "package-comparison" : undefined} onClick={() => select(chosen.slug, days, !comparing)}>
          <Columns3 size={16} aria-hidden/>{comparing ? "Müqayisəni bağla" : "Paketləri müqayisə et"}<ChevronDown size={15} aria-hidden/>
        </button>}/>
    </div>
    {comparing ? <PackageComparison quotes={quotes} selected={chosen} onSelect={plan => select(plan.slug, days, true)}/> : <div className={styles.cards}>
      {quotes.map(plan => {
        const selected = plan.slug === chosen.slug;
        const limits = capacityLabels(plan);
        const example = vipExample(plan.adDiscount);
        return <article key={plan.slug} className={styles.card} data-selected={selected}>
          <div className={styles.art}><PackageArtwork tier={plan.slug}/></div>
          <h2><button type="button" aria-label={plan.name + " paketini seç"} aria-pressed={selected} onClick={() => select(plan.slug, days)}>
            <span>{selected && <Check size={15} strokeWidth={3}/>}</span>{plan.name}
          </button></h2>
          <div className={styles.price}><strong>{plan.price} ₼</strong> / {days} gün{plan.discount > 0 && <small>−{plan.discount}%</small>}</div>
          <h3>{plan.headline}</h3>
          <ul className={styles.points}>
            {plan.highlights.map(point => <li key={point.id}><Check size={14} aria-hidden/>{point.text}</li>)}
          </ul>
          <div className={styles.meta}>
            <strong>{plan.count} xidmət · {plan.ids.size} funksiya</strong>
            <span>{limits.join(" · ")}</span>
          </div>
          <div className={styles.credit}>
            <div><AdCredit plan={plan}/></div>
            <div>İlk gündən {adServices} üçün <b>{plan.adDiscount}% endirim</b>.</div>
            <div className={styles.example}><b>Nümunə</b> · VIP {examplePrice} ₼ olsa, balansdan <b>{example.price}</b> çıxılır.</div>
          </div>
          <button className={styles.preview} type="button" onClick={() => previewBusiness(plan)}>
            {plan.name} nümunəsinə bax <ArrowRight size={15}/>
          </button>
          <button className={styles.details} type="button" aria-haspopup="dialog" onClick={() => {
            select(plan.slug, days); setServicesOpen(true);
          }}>Xidmətlər və qiymət <ArrowRight size={15}/></button>
        </article>;
      })}
    </div>}
    <p className={styles.trial}>Bütün elanları ilk gün yerləşdirə bilərsiniz. Elan 30 gün aktiv qalır. Biznes adı kartda yalnız paket aktiv olduğu müddətdə görünür. Sınaqdır, ödəniş tutulmur.</p>
    <div className={styles.next}>
      <div aria-live="polite"><strong>{chosen.price} ₼</strong><span>{chosen.name} · {days} gün</span></div>
      <p>Reklam balansınıza {chosen.credit} ₼ köçür</p>
      <button type="button" disabled={!ready} onClick={startBusiness}>Davam et <ArrowRight size={16}/></button>
    </div>
    <ListingQuota key={"quota-" + chosen.slug + days} plan={chosen}/>
    <AdBalance key={chosen.slug + days} plan={chosen}/>
    {servicesOpen && <PackageServices plan={chosen} onSelect={plan => select(plan.slug, plan.days)}
      onPreview={() => previewBusiness(chosen)} onClose={() => setServicesOpen(false)}/>}
    <section className={styles.faq}>
      <h2>Tez-tez verilən suallar</h2>
      {faqs.map(([question, answer]) => <details key={question}>
        <summary>{question}<ChevronDown size={18}/></summary><p>{answer}</p>
      </details>)}
      <div className={styles.footerLinks}>
        <Link href="/ownerships">Bütün bizneslərə bax <ArrowRight size={16}/></Link>
        <SupportContact />
      </div>
    </section>
  </div>;
}
