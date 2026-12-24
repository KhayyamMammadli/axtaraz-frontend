"use client";

import { normalizeCatalogText } from "../search/catalog-option-matching";
import { activeListings } from "../ownerships/trial-page";
import { TrialLogo, TrialProfileLinks } from "../ownerships/trial-profile-links";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, Check, ChevronRight, RefreshCw, Store, X } from "lucide-react";
import { paymentTime } from "../payments/payment-review";
import { TrialPackageDialog } from "./trial-package-dialog";
import { TrialListings } from "./trial-listings";
import { PackagePeriod } from "../ownerships/package-switcher";
import { PackageMetrics } from "../ownerships/package-difference";
import { CheckoutFooter } from "../ownerships/checkout-layout";
import { SearchMark } from "@/components/search-mark";
import { IncludedServices } from "../ownerships/package-services";
import { BusinessDialog } from "../ownerships/business-dialog";
import { packageQuotes, plans } from "../ownerships/package-match";
import { currentMembership, membershipSummary, nextMembershipChange, renewTrial, termEnd, type TrialMembership } from "../ownerships/trial-membership";
import { useTrialMemberships } from "../ownerships/use-trial-memberships";
import styles from "./trial-businesses.module.css";

const date = (at: number) => paymentTime(new Date(at).toISOString()).split(",")[0];

function Renewal({ business, now, close, confirm }: {
  business: TrialMembership; now: number; close: () => void; confirm: (days: number) => string | undefined;
}) {
  const [days, setDays] = useState(business.term.days);
  const [error, setError] = useState("");
  const plan = packageQuotes(days).find(p => p.slug === business.slug)!;
  const end = termEnd(business.term);
  const active = now < end;
  const start = Math.max(now, end);
  return <BusinessDialog title="Paketi yenilə" subtitle={business.name + " · Sınaq rejimi"} onClose={close}
    footer={<CheckoutFooter plan={plan} back={close} backLabel="Ləğv et">
      <button type="button" onClick={() => {
        const failure = confirm(days);
        if (failure) setError(failure);
      }}>Ödənişi sına</button>
    </CheckoutFooter>}>
    <div className={styles.renew}>
      <h3>{plan.name} · {days} gün</h3>
      <PackagePeriod plan={plan} select={quote => setDays(quote.days)}/>
      <PackageMetrics plan={plan}/>
      <dl>
        <div><dt>Başlanğıc</dt><dd>{active ? date(start) : "Ödənişdən dərhal sonra"}</dd></div>
        <div><dt>Yeni bitmə tarixi</dt><dd>{date(termEnd({ start, days }))}</dd></div>
        <div><dt>Paketə daxildir</dt><dd><IncludedServices plan={plan}/></dd></div>
        {plan.standardPrice > plan.price && <div><dt>Müddətə görə qənaət</dt><dd>{plan.standardPrice-plan.price} ₼</dd></div>}
      </dl>
      {active && <p>Qalan günləriniz saxlanılır. Yeni limit və balans cari müddət bitəndə açılır. İstifadə olunmamış qalıq növbəti müddətə keçmir.</p>}
      {error && <p role="alert">{error}</p>}
    </div>
  </BusinessDialog>;
}

function MembershipCard({ business, now, renew }: { business: TrialMembership; now: number; renew: () => void }) {
  const [changing, setChanging] = useState(false);
  const [receipt, setReceipt] = useState("");
  const { plan, end, currentDays: days, limit, remaining, balance, next } = membershipSummary(business, now);
  const upcoming = next && packageQuotes(next.days).find(p => p.slug === (next.slug ?? plan.slug));
  return <article className={styles.card}>
    <div className={styles.top}>
      <div className={styles.identity}>
        <TrialLogo key={business.profile?.version} profile={business.profile} name={business.name} className={styles.initial}/>
        <div><h2>{business.name}</h2><span>{plan.name} paketi · {plan.days} gün</span></div>
      </div>
      <span className={styles.status} data-active={days > 0}>{days > 0 && <Check size={14}/>} {days ? "Aktiv" : "Müddəti bitib"}</span>
    </div>
    {days > 0 && <TrialProfileLinks business={business}/>}
    <div className={styles.contents}>
      <span>{days ? "Bitir" : "Bitib"} · {date(end)}</span>
      <IncludedServices plan={plan}/>
    </div>
    <dl className={styles.metrics}>
      <div><dt>Qalan müddət</dt><dd>{days} gün</dd></div>
      <div><dt>Qalan elan limiti</dt><dd>{remaining} <span>/ {limit}</span></dd></div>
      <div><dt>Reklam balansı</dt><dd>{Number.isInteger(balance) ? balance : balance.toFixed(2).replace(".", ",")} ₼</dd></div>
    </dl>
    {days > 0 && <p className={styles.discount}>
      <b>{plan.adDiscount}% endirim</b> · İrəli çək, Təcili, VIP və Premium
      {!balance && <span>Balans bitib. Əlavə ödənişdə də endirim qüvvədədir.</span>}
    </p>}
    <div className={styles.manage}>
      {days > 0 && (!next || plan.tier < plans.length - 1) &&
        <button type="button" className={styles.primary} aria-haspopup="dialog" onClick={() => setChanging(true)}>Paketi dəyiş</button>}
      {!upcoming && <button type="button" className={days ? styles.secondary : styles.primary} onClick={renew}>
        <RefreshCw size={16}/>Paketi yenilə</button>}
    </div>
    {receipt && <p className={styles.receiptNote} role="status">{receipt}</p>}
    {upcoming && <div className={styles.upcoming}>
      <strong><Check size={16}/>Növbəti paket · {upcoming.name} · {upcoming.days} gün</strong>
      <p>{date(end)} tarixində {upcoming.ads} elan və {upcoming.credit} ₼ reklam balansı açılacaq.</p>
    </div>}
    {changing && <TrialPackageDialog business={business} now={now} close={() => setChanging(false)}
      done={message => { setChanging(false); setReceipt(message); }}/>}
    <TrialListings business={business} now={now} available={days > 0}
      remaining={remaining} balance={balance} discount={plan.adDiscount}/>
    <div className={styles.bottom}>
      <p>{days ? "Hər elan dərc olunduğu andan 30 gün aktiv qalır." : "Biznes adını elanlarda yenidən göstərmək üçün paketi yeniləyin."}</p>
    </div>
  </article>;
}

export function TrialBusinesses({ standalone = false }: { standalone?: boolean }) {
  const { rows, ready, error, save } = useTrialMemberships();
  const [now, setNow] = useState(0);
  const [query, setQuery] = useState("");
  const [renewing, setRenewing] = useState<TrialMembership>();
  useEffect(() => {
    if (!rows.length) return;
    let timer: number;
    function update() {
      window.clearTimeout(timer);
      const time = Date.now();
      setNow(time);
      const next = Math.min(...rows.map(row => nextMembershipChange(row, time)));
      if (Number.isFinite(next)) timer = window.setTimeout(update, next - time);
    }
    update();
    window.addEventListener("focus", update);
    return () => { window.clearTimeout(timer); window.removeEventListener("focus", update); };
  }, [rows]);
  const needle = normalizeCatalogText(query);
  const matches = !needle ? rows : rows.filter(row => [row.name, row.profile?.slogan,
    ...activeListings(row,now).map(ad => ad.title)].some(value => normalizeCatalogText(value ?? "").includes(needle)));
  if (!standalone && !rows.length && !error) return null;
  return <section className={standalone ? styles.page : styles.embedded} aria-label="Sınaq biznesləri">
    {standalone && <div className={styles.heading}>
      <Link href="/ownerships/create" aria-label="Paketlərə qayıt"><ArrowLeft size={20}/></Link>
      <h1>Bizneslərim</h1>
    </div>}
    <div className={styles.notice}><b>Sınaq rejimi</b><span>Məlumatlar yalnız bu brauzerdə saxlanılır.</span></div>
    {rows.length > 0 && <div className={styles.search}><SearchMark size={18}/><input type="search" aria-label="Sınaq biznesləri və elanlarında axtar"
      placeholder="Biznes və ya elan axtar" value={query} onChange={e=>setQuery(e.target.value)}/>
      {query && <button type="button" onClick={() => setQuery("")} aria-label="Axtarışı təmizlə"><X size={17}/></button>}
    </div>}
    {error ? <p role="alert">{error}</p> : !ready || (rows.length > 0 && !now) ? <p role="status">Paketlər yüklənir…</p> :
      !rows.length ? <div className={styles.empty}>
        <Store size={28}/><h2>Hələ aktiv paketiniz yoxdur</h2>
        <p>Paket seçib sınaq ödənişini tamamlayın. Biznesinizi buradan idarə edə biləcəksiniz.</p>
      </div> :
      !matches.length ? <p role="status">Uyğun biznes və ya elan tapılmadı.</p> : matches.map(row => {
        const business = currentMembership(row, now);
        return <MembershipCard business={business} key={business.name + ":" + business.term.start} now={now}
        renew={() => setRenewing(business)}/>;
      })}
    {standalone && <Link className={styles.more} href="/ownerships/create">Biznes paketlərinə bax <ChevronRight size={16}/></Link>}
    {renewing && now > 0 && <Renewal business={renewing} now={now} close={() => setRenewing(undefined)}
      confirm={days => {
        const time = Date.now();
        const failure = save(entries => renewTrial(entries, renewing, days, time),
          "Paket məlumatı dəyişib. Pəncərəni bağlayıb cari müddəti yoxlayın.");
        if (!failure) { setRenewing(undefined); setNow(time); }
        return failure;
      }}/>}
  </section>;
}
