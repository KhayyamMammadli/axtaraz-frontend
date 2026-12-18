"use client";

import { Bell, BellRing, ChartNoAxesCombined, ChevronRight } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
import type { Listing } from "../listings/data";
import { observe, supportsPriceHistory, type PricePoint, type PriceWatch } from "./tracking";
import { usePrices } from "./use-tracking";
import { Panel } from "./panel";
import styles from "./plus.module.css";

const money = (amount: number) => amount.toLocaleString("de-DE", { maximumFractionDigits: 2 }) + " ₼";
const date = new Intl.DateTimeFormat("de-DE", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Baku" });
const mobileQuery = "(max-width: 640px)";
function subscribeWidth(change: () => void) {
  const media = window.matchMedia(mobileQuery);
  media.addEventListener("change", change);
  return () => media.removeEventListener("change", change);
}

function Chart({ points }: { points: PricePoint[] }) {
  const values = points.map(p => p.amount);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const first = points[0];
  const last = points[points.length - 1];
  const x = (at: number) => 6 + (at - first.at) / Math.max(1, last.at - first.at) * 308;
  const y = (amount: number) => 94 - (amount - min) / (max - min || 1) * 80;
  const path = points.map(({ at, amount }, i) => (i === 0 ? "M" : " H") + x(at) + (i === 0 ? " " : " V") + y(amount)).join("");
  return <>
    <svg className={styles.chart} viewBox="0 0 320 108" aria-hidden="true">
      <path d="M6 14H314 M6 54H314 M6 94H314" stroke="var(--line)" />
      <path d={path} stroke="currentColor" fill="none" strokeWidth={2.5} strokeLinejoin="round"/>
      {points.map(p => <circle key={p.at} cx={x(p.at)} cy={y(p.amount)} r="3.5" fill="currentColor"/>)}
    </svg>
    <div className={styles.extremes}><span>Ən aşağı<b>{money(min)}</b></span><span>Ən yüksək<b>{money(max)}</b></span></div>
    {first.amount !== last.amount && <p className={styles.delta}>
      İlk qeydlə müqayisədə {money(Math.abs(last.amount - first.amount))} {last.amount > first.amount ? "bahadır" : "ucuzdur"}.
    </p>}
    <ol className={styles.changes}>
      {points.map(({ at, amount }, i) => {
        const delta = i && amount - points[i - 1].amount;
        return <li key={at}><span>{date.format(at)}</span>
          <small>{i ? (delta > 0 ? "+" : "−") + money(Math.abs(delta)) : "İlk qeyd"}</small>
          <b>{money(amount)}</b></li>;
      }).reverse()}
    </ol>
  </>;
}

function History({ listing, sample }: { listing: Listing; sample: boolean }) {
  const { rows, ready, update, error } = usePrices();
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const href = (sample ? "/sample-ad/" : "/ad/") + listing.slug;
  const row = rows.find(item => item.href === href);
  const amount = listing.priceAmount!;
  const [openedAt] = useState(Date.now);
  const example = sample && process.env.NODE_ENV === "development" ? listing.samplePricePoints : undefined;
  const points = example ?? row?.points ?? [];

  // Only store a price after the visitor has explicitly opened history or followed the listing.
  useEffect(() => {
    if (!ready || error || (!open && !row)) return;
    update(list => {
      const previous = list.find(item => item.href === href);
      const current = observe(previous ?? { href, label: listing.title, points: [], watching: false }, amount, openedAt);
      if (previous === current) return list;
      return [current, ...list.filter(item => item.href !== href)];
    });
  }, [ready, error, row, open, href, listing.title, amount, openedAt, update]);

  function toggle() {
    update(list => {
      const prev = list.find(item => item.href === href);
      const current: PriceWatch = { href, label: listing.title, points: prev?.points ?? [], watching: !prev?.watching };
      return [observe(current, amount, Date.now()), ...list.filter(item => item.href !== href)];
    });
  }
  return <>
    <button type="button" className={styles.history} aria-haspopup="dialog" onClick={() => { setExpanded(false); setOpen(true); }}>
      <ChartNoAxesCombined size={17} />Qiymət tarixçəsi <span>{row?.drop ? money(row.drop) + " eniş" : "Axtar Plus"}</span><ChevronRight size={15}/>
    </button>
    {open && <Panel title="Qiymət tarixçəsi" close={() => setOpen(false)}>
      <p className={styles.subject}>{listing.title}</p>
      <strong className={styles.amount} data-sale={!!listing.oldPrice}>{money(amount)}</strong>
      {row?.drop && <p role="status">Son qeyddə {money(row.drop)} ucuzlaşıb.</p>}
      {points.length > 1 ? <>
        {example && <p className={styles.hint}>Sınaq elanı · Nümunə qiymətlər</p>}
        {!expanded ? <div className={styles.offer}>
          <b>Axtar Plus</b>
          <p>Qiymət {points.length - 1} dəfə dəyişib. Artım və enişləri tarix üzrə müqayisə edin.</p>
          <button className={styles.primary} onClick={() => setExpanded(true)}>Tam tarixçəyə bax</button>
          <small>Sınaq rejimi · Ödəniş tutulmur</small>
        </div> : <><Chart points={points}/><p className={styles.hint}>Elan qiymətləridir. Faktiki satış məbləği fərqli ola bilər.</p></>}
      </> : <p className={styles.hint}>{listing.oldPrice && <>Əvvəlki qiymət {listing.oldPrice}. Dəyişiklik tarixi məlum deyil. </>}Hələ tarixli qiymət dəyişikliyi qeydə alınmayıb.</p>}
      {!example && <p className={styles.hint}>Yalnız bu brauzerdə elanı açdığınız zaman müşahidə edilən qiymətlər saxlanır.</p>}
      <button type="button" className={styles.watch} disabled={!ready} onClick={toggle} aria-pressed={!!row?.watching}>
        {row?.watching ? <BellRing size={17}/> : <Bell size={17}/>}
        {row?.watching ? "İzləməni dayandır" : "Qiymət düşəndə xəbər ver"}
      </button>
      {row?.watching && <p role="status" className={styles.hint}>Qiymət izlənir. Elanı bu brauzerdə yenidən açanda qiymət yoxlanacaq.</p>}
      {error && <p role="alert">{error}</p>}
      {row && <button className={styles.clear} onClick={() => {
        if (update(list => list.filter(item => item.href !== href))) setOpen(false);
      }}>Yerli qeydləri və izləməni sil</button>}
    </Panel>}
  </>;
}

export function PriceHistory({ listing, mobile = false, sample }: { listing: Listing; mobile?: boolean; sample: boolean }) {
  const narrow = useSyncExternalStore(subscribeWidth, () => window.matchMedia(mobileQuery).matches, () => false);
  if (mobile !== narrow || !supportsPriceHistory(listing.categoryId) || listing.adType !== "offer" || listing.inactive
    || !listing.priceAmount || !Number.isFinite(listing.priceAmount) || listing.priceAmount <= 0) return null;
  return <History key={listing.slug} listing={listing} sample={sample}/>;
}
