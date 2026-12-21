"use client";

import Link from "next/link";
import { accountPages } from "./account-pages";
import { expenseReport, expenseRowKey, reconciledTotals, refundLabel, type Expense } from "./report-values";
import { useEffect, useMemo, useState } from "react";
import { Megaphone, ReceiptText, Store, Wallet } from "lucide-react";
import { LoadingSpinner } from "@/components/loading-spinner";
import { formatAzn } from "@/features/payments/api";
import styles from "./account-costs.module.css";

type Cost = Expense & {
  keyword: string; title: string | null; days: number | null;
  payment_direction: string;
};
type Costs = { items: Cost[]; mismatch?: boolean; totals: { total: string; user: string; business: string; count: number; refunded?: string }; meta: { current_page: number; last_page: number; total: number } };

const kinds = [
  { id: "", label: "Hamısı" },
  { id: "user", label: "Elan xidmətləri" },
  { id: "business", label: "Biznes paketləri" },
];

/** vip => VIP, package_business => "Business paketi": the keyword of the payment as a readable name */
export function costKeywordLabel(keyword: string) {
  const names: Record<string, string> = { vip: "VIP", premium: "Premium", urgent: "Təcili" };
  if (names[keyword]) return names[keyword];
  if (keyword.startsWith("package_")) return `${keyword.slice(8).replace(/[-_]/g, " ").replace(/^./, letter => letter.toUpperCase())} paketi`;
  return keyword;
}

/**
 * "Xərclər" section of the cabinet: every payment of the customer (user_costs) and of the customer's businesses
 * (business_costs) with its keyword, cost, date, transaction number and payment center.
 */
export function AccountCosts() {
  const [query, setQuery] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [all, setAll] = useState<Cost[] | null>(null);
  const filtered = !!(query.trim() || from || to);
  const [kind, setKind] = useState("");
  const [page, setPage] = useState(1);
  const [paged, setData] = useState<Costs | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const fetchPage = filtered ? 1 : page;
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setError("");
    setAll(null);
    const params = new URLSearchParams({ ...(kind ? { kind } : {}), ...(fetchPage > 1 ? { page: String(fetchPage) } : {}) });
    if (filtered) {
      const url = "/api/my/costs" + (kind ? "?kind=" + kind : "");
      const timer = window.setTimeout(() => {
        accountPages<Cost>(url, controller.signal, expenseRowKey).then(items => { if (!controller.signal.aborted) setAll(items); })
          .catch(() => { if (!controller.signal.aborted) setError("Xərclər yüklənmədi."); })
          .finally(() => { if (!controller.signal.aborted) setLoading(false); });
      }, 200);
      return () => { clearTimeout(timer); controller.abort(); };
    }
    fetch(`/api/my/costs${params.size ? `?${params}` : ""}`, { cache: "no-store", signal: controller.signal }).then(async response => {
      const payload = await response.json();
      if (!response.ok || !Array.isArray(payload.data?.items)) throw new Error(payload.message || "Xərclər yüklənmədi.");
      if (controller.signal.aborted) return;
      const page = payload.data as Costs;
      // Keep global totals server-side when other pages exist.
      const { results, totals } = expenseReport(page.items, "", "", "");
      const complete = page.meta?.last_page === 1 && page.meta.total === page.items.length;
      setData({ ...page, items: results,
        mismatch: !reconciledTotals(page.totals, complete ? totals : undefined),
        totals: complete && Number(totals.refunded) > 0 ? totals : page.totals,
      });
    }).catch(reason => { if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Xərclər yüklənmədi."); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [kind, fetchPage, attempt, filtered]);

  const report = useMemo(() => {
    if (!filtered || !all) return null;
    try { return expenseReport(all, query, from, to); } catch { return null; }
  }, [all, filtered, from, query, to]);
  const invalid = from && to && from > to;
  const data = !filtered ? paged : report && !invalid ? {
    items: report.results.slice((page - 1) * 20, page * 20), totals: report.totals,
    meta: { current_page: page, last_page: Math.ceil(report.results.length / 20), total: report.results.length },
  } : null;
  const totals = data?.totals;
  const mismatch = !loading && !error && !filtered && paged?.mismatch;
  const showTotals = totals && !loading && !error && reconciledTotals(totals);
  return <div className={styles.panel} aria-busy={loading}>
    {mismatch && <p role="alert">Xərc bölgüsü yekunla uyğun gəlmir. Əməliyyatları qəbzlərlə tutuşdurun.</p>}
    {showTotals && totals && <div className={styles.cards}>
      <div className={`${styles.card} ${styles.total}`}><span><Wallet size={20}/></span><small>Ümumi xərc</small><strong>{formatAzn(totals?.total ?? "0.00")} AZN</strong><em>{totals?.count ?? 0} əməliyyat</em></div>
      <div className={styles.card}><span><Megaphone size={20}/></span><small>Elan xidmətləri</small><strong>{formatAzn(totals?.user ?? "0.00")} AZN</strong><em>VIP, Premium, Təcili</em></div>
      <div className={styles.card}><span><Store size={20}/></span><small>Biznes paketləri</small><strong>{formatAzn(totals?.business ?? "0.00")} AZN</strong><em>Bizneslərimin ödənişləri</em></div>
    </div>}
    {showTotals && totals?.refunded && Number(totals.refunded) > 0 && <p>Geri ödənişlər çıxılıb · {totals.refunded} AZN</p>}
    <div className={styles.searchFields}>
      <label>Ödəniş nömrəsi<input type="search" value={query} onChange={e => { setQuery(e.target.value); setPage(1); }}/></label>
      <label>Başlanğıc<input type="date" value={from} max={to || undefined} onChange={e => { setFrom(e.target.value); setPage(1); }}/></label>
      <label>Son tarix<input type="date" value={to} min={from || undefined} onChange={e => { setTo(e.target.value); setPage(1); }}/></label>
      {filtered && <button type="button" onClick={() => { setQuery(""); setFrom(""); setTo(""); setPage(1); }}>Təmizlə</button>}
    </div>
    <div className={styles.filters} role="group" aria-label="Xərc növü">{kinds.map(item => <button type="button" key={item.id} aria-pressed={kind === item.id} className={kind === item.id ? styles.active : ""} onClick={() => { setKind(item.id); setPage(1); }}>{item.label}</button>)}</div>
    {invalid ? <p role="alert">Son tarix başlanğıcdan əvvəl ola bilməz.</p> :
      filtered && all && !report ? <p role="alert">Xərc məlumatı natamamdır.</p> : loading ? <LoadingSpinner label="Xərclər yüklənir" size="page"/> : error ? <p className={styles.error} role="alert">{error} <button type="button" onClick={() => setAttempt(value => value + 1)}>Yenidən cəhd et</button></p> : !data?.items.length && filtered ? <p role="status">Uyğun əməliyyat tapılmadı.</p> : !data?.items.length ? <div className={styles.empty}><ReceiptText size={36}/><h2>Hələ ödəniş yoxdur</h2><p>Elan xidmətləri və biznes paketləri üçün etdiyiniz ödənişlər burada görünəcək.</p></div> : <div className={styles.tableWrap}><table className={styles.table}>
      <caption className="sr-only">Xərclərim</caption>
      <thead><tr><th scope="col">Tarix</th><th scope="col">Növ</th><th scope="col">Xidmət</th><th scope="col">Nə üçün</th><th scope="col">Müddət</th><th scope="col">Ödəniş nömrəsi</th><th scope="col">Ödəniş mərkəzi</th><th scope="col">Məbləğ</th></tr></thead>
      <tbody>{data.items.map(item => <tr key={expenseRowKey(item)}>
        <td className={styles.date}>{item.paid_at}</td>
        <td><span className={`${styles.kind} ${item.kind === "business" ? styles.business : styles.user}`}>{item.kind === "business" ? <Store size={13}/> : <Megaphone size={13}/>}{item.kind === "business" ? "Biznes" : "Elan"}</span></td>
        <td><strong>{costKeywordLabel(item.keyword)}</strong></td>
        <td className={styles.title}>{item.title || "—"}</td>
        <td>{item.days ? `${item.days} gün` : "—"}</td>
        <td className={styles.mono}>{/^[A-Za-z0-9]{10,64}$/.test(item.transaction_id)
          ? <Link prefetch={false} href={"/account/costs?payment=" + item.transaction_id} scroll={false}>{item.transaction_id}</Link>
          : item.transaction_id}
          {item.refund_id && <div>Geri ödəniş № {item.refund_id}</div>}
          {item.original_transaction_id && <div>İlkin əməliyyat · <button type="button" onClick={() => {
            setQuery(item.original_transaction_id!); setPage(1); setFrom(""); setTo("");
          }}>{item.original_transaction_id}</button></div>}</td>
        <td>{item.payment_direction}</td>
        <td className={styles.cost}>{[refundLabel(item, all ?? data.items), formatAzn(item.cost) + " AZN"].filter(Boolean).join(" · ")}</td>
      </tr>)}</tbody>
    </table></div>}
    {data && data.meta.last_page > 1 && <nav className={styles.pages} aria-label="Xərc səhifələri"><button type="button" disabled={page <= 1 || loading} onClick={() => setPage(value => value - 1)}>Əvvəlki</button><span>{data.meta.current_page} / {data.meta.last_page}</span><button type="button" disabled={page >= data.meta.last_page || loading} onClick={() => setPage(value => value + 1)}>Növbəti</button></nav>}
  </div>;
}
