"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Megaphone, Eye, MessageCircle, Heart, Store, Rss, RefreshCw, Mail, Send, Inbox, Wallet, CalendarRange } from "lucide-react";
import { formatAzn } from "@/features/payments/api";
import { costKeywordLabel } from "./account-costs";
import { LoadingSpinner } from "@/components/loading-spinner";
import styles from "./account-statistics.module.css";

type Day = { date: string; views: number; messages: number; favorites: number; announcements: number };
type TopAnnouncement = { id: number; id_slug: string; title: string; image: string | null; status: string; level: string; views: number; favorites: number; discussions: number };
type BusinessItem = { id: number; title: string; status: string; subdomain: string | null; image: string | null; announcements: number; views: number; favorites: number };
type TopPost = { id: number; title: string; slug: string; status: string; image: string | null; views: number; favorites: number };
export type AccountStatistics = {
  period: { days: number; from: string; to: string };
  summary: { announcements: number; active_announcements: number; views: number; messages_received: number; favorites: number; businesses: number; posts: number };
  announcements: { total: number; by_status: Record<string, number>; by_level: Record<string, number>; by_ad_type: Record<string, number>; views: number; average_views: number; period_created: number; top: TopAnnouncement[] };
  views: { total: number; announcements: number; posts: number; period: number; tracked_since: string | null };
  messages: { discussions: number; period_discussions: number; received: number; sent: number; unread: number; period_received: number };
  favorites: { total: number; announcements: number; businesses: number; posts: number; period: number };
  businesses: { total: number; by_status: Record<string, number>; items: BusinessItem[] };
  posts: { total: number; by_status: Record<string, number>; views: number; top: TopPost[] };
  timeline: Day[];
  /** Payments: the own ones and the ones of the businesses. Amounts are exact decimal strings of the server (AZN). */
  costs?: { total: string; user: string; business: string; count: number; period: string; period_user: string; period_business: string; period_count: number; by_keyword: { keyword: string; count: number; cost: string }[]; timeline: { date: string; cost: string }[] };
};

const periods = [{ days: 7, label: "7 gün" }, { days: 30, label: "30 gün" }, { days: 90, label: "90 gün" }, { days: 365, label: "1 il" }];
const metrics = [
  { key: "views", label: "Baxışlar", color: "#536bff" },
  { key: "messages", label: "Mesajlar", color: "#ff3655" },
  { key: "favorites", label: "Seçilmişlər", color: "#f5a524" },
  { key: "announcements", label: "Yeni elanlar", color: "#1fb07a" },
] as const;
type MetricKey = typeof metrics[number]["key"];
const announcementStatuses: Record<string, { label: string; color: string }> = {
  ACTIVE: { label: "Aktiv", color: "#1fb07a" }, PENDING: { label: "Yoxlanışda", color: "#f5a524" }, ENTRY: { label: "İlkin yoxlanışda", color: "#ffc857" },
  REWORK: { label: "Dəyişiklik yoxlanılır", color: "#8a7dff" }, REEDIT: { label: "Düzəliş tələb olunur", color: "#ff8a3d" },
  CANCELLED: { label: "Ləğv edilib", color: "#ff3655" }, FINISHED: { label: "Vaxtı bitmiş", color: "#9aa3b1" },
};
const commonStatuses: Record<string, { label: string; color: string }> = {
  active: { label: "Aktiv", color: "#1fb07a" }, pending: { label: "Yoxlanışda", color: "#f5a524" },
  rework: { label: "Dəyişiklik yoxlanılır", color: "#8a7dff" }, banned: { label: "İmtina edilmiş", color: "#ff3655" },
};
const levels: Record<string, string> = { simple: "Sadə", premium: "Premium", vip: "VIP" };
const number = new Intl.NumberFormat("az-AZ");
const fmt = (value: number) => number.format(value);
const shortDate = (date: string) => { const [, m, d] = date.split("-"); return `${d}.${m}`; };

/** Daily points, grouped by week when the period is long */
function bucket(timeline: Day[]): Day[] {
  if (timeline.length <= 90) return timeline;
  const weeks: Day[] = [];
  for (let i = 0; i < timeline.length; i += 7) {
    const slice = timeline.slice(i, i + 7);
    weeks.push(slice.reduce((sum, day) => ({ ...sum, views: sum.views + day.views, messages: sum.messages + day.messages, favorites: sum.favorites + day.favorites, announcements: sum.announcements + day.announcements }), { ...slice[0], views: 0, messages: 0, favorites: 0, announcements: 0 }));
  }
  return weeks;
}

function TimelineChart({ data, metric, color }: { data: Day[]; metric: MetricKey; color: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const width = 720, height = 240, pad = { top: 16, right: 12, bottom: 28, left: 36 };
  const values = data.map(day => day[metric]);
  const max = Math.max(4, ...values);
  const niceMax = Math.ceil(max / 4) * 4;
  const x = (i: number) => pad.left + (data.length <= 1 ? 0 : (i / (data.length - 1)) * (width - pad.left - pad.right));
  const y = (v: number) => pad.top + (1 - v / niceMax) * (height - pad.top - pad.bottom);
  const line = values.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("");
  const area = `${line}L${x(values.length - 1)},${y(0)}L${x(0)},${y(0)}Z`;
  const labelEvery = Math.max(1, Math.ceil(data.length / 8));
  const total = values.reduce((a, b) => a + b, 0);
  return <div className={styles.chartWrap}>
    <svg viewBox={`0 0 ${width} ${height}`} className={styles.chart} role="img" aria-label={`Qrafik: cəmi ${total}`}
      onMouseLeave={() => setHover(null)}
      onMouseMove={event => { const box = event.currentTarget.getBoundingClientRect(); const px = (event.clientX - box.left) / box.width * width; const i = Math.round((px - pad.left) / (width - pad.left - pad.right) * (data.length - 1)); setHover(Math.min(data.length - 1, Math.max(0, i))); }}>
      <defs><linearGradient id={`grad-${metric}`} x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor={color} stopOpacity=".22"/><stop offset="100%" stopColor={color} stopOpacity="0"/></linearGradient></defs>
      {[0, 1, 2, 3, 4].map(step => { const v = niceMax / 4 * step; return <g key={step}><line x1={pad.left} x2={width - pad.right} y1={y(v)} y2={y(v)} className={styles.grid}/><text x={pad.left - 8} y={y(v) + 4} textAnchor="end" className={styles.axis}>{fmt(v)}</text></g>; })}
      {data.map((day, i) => i % labelEvery === 0 && <text key={day.date} x={x(i)} y={height - 8} textAnchor="middle" className={styles.axis}>{shortDate(day.date)}</text>)}
      <path d={area} fill={`url(#grad-${metric})`}/>
      <path d={line} fill="none" stroke={color} strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round"/>
      {hover !== null && <g><line x1={x(hover)} x2={x(hover)} y1={pad.top} y2={y(0)} className={styles.cursor}/><circle cx={x(hover)} cy={y(values[hover])} r="5" fill="#fff" stroke={color} strokeWidth="2.5"/></g>}
    </svg>
    {hover !== null && <div className={styles.tooltip} style={{ left: `${x(hover) / width * 100}%` }}><span>{shortDate(data[hover].date)}</span><strong>{fmt(values[hover])}</strong></div>}
  </div>;
}

function Donut({ parts, center, caption }: { parts: { label: string; value: number; color: string }[]; center: number; caption: string }) {
  const total = parts.reduce((sum, part) => sum + part.value, 0);
  const r = 52, c = 2 * Math.PI * r;
  let offset = 0;
  return <div className={styles.donutRow}>
    <svg viewBox="0 0 140 140" className={styles.donut} role="img" aria-label={`${caption}: ${center}`}>
      <circle cx="70" cy="70" r={r} fill="none" stroke="#f0f2f6" strokeWidth="16"/>
      {total > 0 && parts.filter(part => part.value > 0).map(part => { const length = part.value / total * c; const el = <circle key={part.label} cx="70" cy="70" r={r} fill="none" stroke={part.color} strokeWidth="16" strokeDasharray={`${Math.max(0, length - 2)} ${c}`} strokeDashoffset={-offset} transform="rotate(-90 70 70)"/>; offset += length; return el; })}
      <text x="70" y="68" textAnchor="middle" className={styles.donutValue}>{fmt(center)}</text>
      <text x="70" y="88" textAnchor="middle" className={styles.donutCaption}>{caption}</text>
    </svg>
    <ul className={styles.legend}>{parts.map(part => <li key={part.label}><i style={{ background: part.color }}/>{part.label}<strong>{fmt(part.value)}</strong></li>)}</ul>
  </div>;
}

function Bars({ rows }: { rows: { label: string; value: number; color?: string }[] }) {
  const max = Math.max(1, ...rows.map(row => row.value));
  return <ul className={styles.bars}>{rows.map(row => <li key={row.label}><span>{row.label}</span><div><i style={{ width: `${row.value / max * 100}%`, background: row.color || "#536bff" }}/></div><strong>{fmt(row.value)}</strong></li>)}</ul>;
}

function StatusBadge({ status, map }: { status: string; map: Record<string, { label: string; color: string }> }) {
  const item = map[status] || { label: status, color: "#9aa3b1" };
  return <span className={styles.badge} style={{ color: item.color, background: `${item.color}16` }}>{item.label}</span>;
}

export function AccountStatistics() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState<AccountStatistics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [metric, setMetric] = useState<MetricKey>("views");
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setError("");
    void fetch(`/api/my/statistics?days=${days}`, { cache: "no-store", signal: controller.signal }).then(async response => {
      const payload = await response.json();
      if (!response.ok || !payload.data) throw new Error(payload.message || "Statistika yüklənmədi.");
      if (!controller.signal.aborted) setData(payload.data);
    }).catch(err => { if (!controller.signal.aborted) setError(err instanceof Error ? err.message : "Statistika yüklənmədi."); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [days, attempt]);
  const timeline = useMemo(() => bucket(data?.timeline ?? []), [data]);

  if (!data && loading) return <LoadingSpinner label="Statistika yüklənir" size="page"/>;
  if (!data) return <p role="alert" className={styles.error}>{error} <button type="button" onClick={() => setAttempt(value => value + 1)}><RefreshCw size={14}/> Yenidən cəhd et</button></p>;

  const active = metrics.find(item => item.key === metric)!;
  const periodTotals: Record<MetricKey, number> = { views: data.views.period, messages: data.messages.period_received, favorites: data.favorites.period, announcements: data.announcements.period_created };
  const cards = [
    { label: "Bizneslər", value: data.summary.businesses, hint: `${fmt(data.businesses.by_status.active ?? 0)} aktiv`, icon: Store, color: "#8a7dff", href: "/account/businesses" },
    { label: "Elanlar", value: data.summary.announcements, hint: `${fmt(data.summary.active_announcements)} aktiv`, icon: Megaphone, color: "#1fb07a", href: "/account/listings" },
    { label: "Baxışlar", value: data.summary.views, hint: `Elan başına ${fmt(data.announcements.average_views)}`, icon: Eye, color: "#536bff" },
    { label: "Gələn mesajlar", value: data.summary.messages_received, hint: `${fmt(data.messages.unread)} oxunmamış`, icon: MessageCircle, color: "#ff3655", href: "/messages" },
    { label: "Seçilmişlərdə", value: data.summary.favorites, hint: `Son ${data.period.days} gündə +${fmt(data.favorites.period)}`, icon: Heart, color: "#f5a524" },
    { label: "Bloqlar", value: data.summary.posts, hint: `${fmt(data.posts.views)} baxış`, icon: Rss, color: "#20a4d8", href: "/account/posts" },
  ];

  return <div className={styles.panel} aria-busy={loading}>
    <div className={styles.head}>
      <div><h2>Statistika</h2><p>{shortDate(data.period.from)}.{data.period.from.slice(0, 4)} – {shortDate(data.period.to)}.{data.period.to.slice(0, 4)}</p></div>
      <div className={styles.periods} role="group" aria-label="Dövr">{periods.map(period => <button key={period.days} type="button" aria-pressed={days === period.days} className={days === period.days ? styles.activePeriod : ""} onClick={() => setDays(period.days)}>{period.label}</button>)}</div>
    </div>
    {error && <p role="alert" className={styles.error}>{error}</p>}

    <div className={styles.cards}>{cards.map(({ label, value, hint, icon: Icon, color, href }) => {
      const body = <><span className={styles.cardIcon} style={{ color, background: `${color}14` }}><Icon size={20}/></span><span className={styles.cardLabel}>{label}</span><strong>{fmt(value)}</strong><small>{hint}</small></>;
      return href ? <Link key={label} href={href} className={styles.card}>{body}</Link> : <div key={label} className={styles.card}>{body}</div>;
    })}</div>

    <section className={styles.box} aria-label="Aktivlik qrafiki">
      <div className={styles.boxHead}><h3>Aktivlik</h3><div className={styles.metricTabs} role="tablist">{metrics.map(item => <button key={item.key} role="tab" type="button" aria-selected={metric === item.key} className={metric === item.key ? styles.activeMetric : ""} style={metric === item.key ? { color: item.color, borderColor: item.color } : undefined} onClick={() => setMetric(item.key)}>{item.label}<span>{fmt(periodTotals[item.key])}</span></button>)}</div></div>
      <TimelineChart data={timeline} metric={metric} color={active.color}/>
      {metric === "views" && <p className={styles.note}>{data.views.tracked_since ? `Günlük baxışlar ${data.views.tracked_since.split("-").reverse().join(".")} tarixindən hesablanır. ` : "Günlük baxışlar yeni hesablanmağa başlayıb. "}Ümumi baxış sayı: {fmt(data.views.total)}.</p>}
      {timeline.length !== data.timeline.length && <p className={styles.note}>Qrafikdə hər nöqtə bir həftəni göstərir.</p>}
    </section>

    {data.costs && <section className={`${styles.box} ${styles.costsBox}`} aria-label="Xərclər">
      <div className={styles.boxHead}><h3>Xərclər</h3><Link href="/account/costs">Bütün xərclər</Link></div>
      <div className={styles.miniStats}>
        <div><CalendarRange size={18}/><span>Son {data.period.days} gündə</span><strong>{formatAzn(data.costs.period)} AZN</strong></div>
        <div><Wallet size={18}/><span>Ümumi xərc</span><strong>{formatAzn(data.costs.total)} AZN</strong></div>
        <div><Megaphone size={18}/><span>Elan xidmətləri (dövr)</span><strong>{formatAzn(data.costs.period_user)} AZN</strong></div>
        <div><Store size={18}/><span>Biznes paketləri (dövr)</span><strong>{formatAzn(data.costs.period_business)} AZN</strong></div>
      </div>
      {data.costs.by_keyword.length ? <ul className={styles.bars}>{data.costs.by_keyword.map(row => { const max = Math.max(1, ...data.costs!.by_keyword.map(item => Number(item.cost))); return <li key={row.keyword}><span>{costKeywordLabel(row.keyword)}</span><div><i style={{ width: `${Number(row.cost) / max * 100}%`, background: "#e08a00" }}/></div><strong>{formatAzn(row.cost)} AZN</strong></li>; })}</ul> : <p className={styles.note}>Son {data.period.days} gündə ödəniş edilməyib.</p>}
      <p className={styles.note}>Son {data.period.days} gündə {fmt(data.costs.period_count)} ödəniş, ümumilikdə {fmt(data.costs.count)} ödəniş.</p>
    </section>}

    <section className={styles.box} aria-label="Bizneslər">
      <div className={styles.boxHead}><h3>Bizneslər</h3><Link href="/account/businesses">Bizneslərim</Link></div>
      {data.businesses.items.length ? <ul className={styles.list}>{data.businesses.items.map(item => <li key={item.id}>
        {item.image ? <img src={item.image} alt="" loading="lazy"/> : <span className={styles.noImage}><Store size={16}/></span>}
        <div><strong>{item.title}</strong><StatusBadge status={item.status} map={commonStatuses}/></div>
        <dl><div><dt>Elan</dt><dd>{fmt(item.announcements)}</dd></div><div><dt>Baxış</dt><dd>{fmt(item.views)}</dd></div><div><dt>Seçilmiş</dt><dd>{fmt(item.favorites)}</dd></div></dl>
      </li>)}</ul> : <p className={styles.empty}>Hələ biznes yoxdur. <Link href="/ownerships/create">Biznes yarat</Link></p>}
    </section>

    <div className={styles.twoCols}>
      <section className={styles.box} aria-label="Elanlar statusa görə">
        <div className={styles.boxHead}><h3>Elanlar statusa görə</h3></div>
        <Donut caption="elan" center={data.announcements.total} parts={Object.entries(data.announcements.by_status).filter(([key, value]) => value > 0 || ["ACTIVE", "PENDING", "FINISHED"].includes(key)).map(([key, value]) => ({ label: announcementStatuses[key]?.label ?? key, value, color: announcementStatuses[key]?.color ?? "#9aa3b1" }))}/>
      </section>
      <section className={styles.box} aria-label="Mesajlar">
        <div className={styles.boxHead}><h3>Mesajlar</h3><Link href="/messages">Mesajlara keç</Link></div>
        <div className={styles.miniStats}>
          <div><Inbox size={18}/><span>Gələn</span><strong>{fmt(data.messages.received)}</strong></div>
          <div><Send size={18}/><span>Göndərilən</span><strong>{fmt(data.messages.sent)}</strong></div>
          <div><Mail size={18}/><span>Oxunmamış</span><strong>{fmt(data.messages.unread)}</strong></div>
          <div><MessageCircle size={18}/><span>Elanlarınıza yazışma</span><strong>{fmt(data.messages.discussions)}</strong></div>
        </div>
        <p className={styles.note}>Son {data.period.days} gündə {fmt(data.messages.period_received)} mesaj, {fmt(data.messages.period_discussions)} yeni yazışma.</p>
      </section>
    </div>

    <div className={styles.twoCols}>
      <section className={styles.box} aria-label="Elan paketləri">
        <div className={styles.boxHead}><h3>Elan növləri</h3></div>
        <Bars rows={["simple", "premium", "vip"].map(key => ({ label: levels[key], value: data.announcements.by_level[key] ?? 0, color: key === "vip" ? "#ff3655" : key === "premium" ? "#f5a524" : "#536bff" }))}/>
      </section>
      <section className={styles.box} aria-label="Seçilmişlər">
        <div className={styles.boxHead}><h3>Seçilmişlərə əlavə olunma</h3></div>
        <Bars rows={[{ label: "Elanlar", value: data.favorites.announcements, color: "#1fb07a" }, { label: "Bizneslər", value: data.favorites.businesses, color: "#8a7dff" }, { label: "Bloqlar", value: data.favorites.posts, color: "#20a4d8" }]}/>
      </section>
    </div>

    <section className={styles.box} aria-label="Ən çox baxılan elanlar">
      <div className={styles.boxHead}><h3>Ən çox baxılan elanlar</h3><Link href="/account/listings">Bütün elanlar</Link></div>
      {data.announcements.top.length ? <div className={styles.tableWrap}><table className={styles.table}><thead><tr><th scope="col">Elan</th><th scope="col">Status</th><th scope="col">Baxış</th><th scope="col">Seçilmiş</th><th scope="col">Yazışma</th></tr></thead><tbody>
        {data.announcements.top.map(item => { const max = data.announcements.top[0]?.views || 1; return <tr key={item.id}>
          <td><Link href={`/product/${item.id_slug}`} className={styles.identity}>{item.image ? <img src={item.image} alt="" loading="lazy"/> : <span className={styles.noImage}><Megaphone size={16}/></span>}<strong>{item.title}</strong>{item.level !== "simple" && <em>{levels[item.level] ?? item.level}</em>}</Link></td>
          <td><StatusBadge status={item.status} map={announcementStatuses}/></td>
          <td><div className={styles.inlineBar}><i style={{ width: `${item.views / max * 100}%` }}/><span>{fmt(item.views)}</span></div></td>
          <td>{fmt(item.favorites)}</td><td>{fmt(item.discussions)}</td>
        </tr>; })}
      </tbody></table></div> : <p className={styles.empty}>Hələ elan yoxdur. <Link href="/product/create">Elan yerləşdir</Link></p>}
    </section>

    <section className={styles.box} aria-label="Bloqlar">
        <div className={styles.boxHead}><h3>Bloqlar</h3><Link href="/account/posts">Bloqlarım</Link></div>
        {data.posts.total ? <>
          <Bars rows={Object.entries(data.posts.by_status).map(([key, value]) => ({ label: commonStatuses[key]?.label ?? key, value, color: commonStatuses[key]?.color }))}/>
          <h4 className={styles.subTitle}>Ən çox oxunan</h4>
          <ul className={styles.list}>{data.posts.top.map(item => <li key={item.id}>
            {item.image ? <img src={item.image} alt="" loading="lazy"/> : <span className={styles.noImage}><Rss size={16}/></span>}
            <div><strong>{item.title}</strong><StatusBadge status={item.status} map={commonStatuses}/></div>
            <dl><div><dt>Baxış</dt><dd>{fmt(item.views)}</dd></div><div><dt>Seçilmiş</dt><dd>{fmt(item.favorites)}</dd></div></dl>
          </li>)}</ul>
        </> : <p className={styles.empty}>Hələ bloq yoxdur. <Link href="/posts/create">Bloq yaz</Link></p>}
    </section>
  </div>;
}
