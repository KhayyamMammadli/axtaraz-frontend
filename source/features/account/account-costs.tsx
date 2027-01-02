"use client";

import Link from "next/link";
import { accountJson } from "@/features/auth/account-scope";
import { accountPages } from "./account-pages";
import { expenseReport, expenseRowKey, reconciledTotals, refundLabel, type Expense } from "./report-values";
import { useEffect, useMemo, useState } from "react";
import { ChevronDown, ReceiptText, SlidersHorizontal } from "lucide-react";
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
  const names: Record<string, string> = { vip: "VIP", premium: "Premium", urgent: "Təcili", listing_bundle: "Elan paketi", business_chosen: "Seçilmiş biznes" };
  if (!keyword) return "Digər xidmət";
  if (Object.hasOwn(names, keyword)) return names[keyword];
  if (keyword.startsWith("package_")) return `${keyword.slice(8).replace(/[-_]/g, " ").replace(/^./, letter => letter.toUpperCase())} paketi`;
  return keyword.replace(/[_-]/g, " ");
}

/**
 * "Xərclər" section of the cabinet: every payment of the customer (user_costs) and of the customer's businesses
 * (business_costs) with its keyword, cost, date, transaction number and payment center.
 */
export function AccountCosts() {
  const [query, setQuery] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [expanded, setExpanded] = useState(false);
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
    void accountJson(`/api/my/costs${params.size ? `?${params}` : ""}`, { cache: "no-store", signal: controller.signal }).then(({ response, payload }) => {
      if (!response.ok || !Array.isArray(payload?.data?.items) || !Number.isSafeInteger(payload.data.meta?.last_page))
        throw new Error(payload?.message || "Xərclər yüklənmədi.");
      if (controller.signal.aborted) return;
      const page = payload.data as Costs;
      // Keep global totals server-side when other pages exist.
      const { results, totals } = expenseReport(page.items, "", "", "");
      const complete = page.meta?.last_page === 1 && page.meta.total === page.items.length;
      // The API always returns all-time totals, even when the rows are limited by kind.
      const scoped = kind && reconciledTotals(page.totals) ? {
        user: kind === "user" ? page.totals.user : "0.00",
        business: kind === "business" ? page.totals.business : "0.00",
        total: kind === "business" ? page.totals.business : page.totals.user,
        count: page.meta.total,
      } : page.totals;
      setData({ ...page, items: results,
        mismatch: !reconciledTotals(scoped, complete ? totals : undefined),
        totals: complete && Number(totals.refunded) > 0 ? totals : scoped,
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
  const showTotals = totals && !loading && !error && !mismatch && reconciledTotals(totals);
  const selected = kinds.find(item => item.id === kind);
  const clear = () => { setQuery(""); setFrom(""); setTo(""); setKind(""); setPage(1); };
  return <div className={styles.panel} aria-busy={loading}>
    <div className={styles.summary} aria-live="polite">
      {showTotals ? <>
        <div><span>{kind ? selected?.label : filtered ? "Seçilmiş xərclər" : "Ümumi xərc"}</span>
          <strong>{formatAzn(totals.total)} AZN</strong>
          <span>{totals.count} əməliyyat</span>
        </div>
        {!kind && <dl>
          <div><dt>Elan xidmətləri</dt><dd>{formatAzn(totals.user)} AZN</dd></div>
          <div><dt>Biznes paketləri</dt><dd>{formatAzn(totals.business)} AZN</dd></div>
        </dl>}
      </> : <span>{loading ? "Yekun hesablanır…" : "Yekun göstərilmir"}</span>}
    </div>
    {mismatch && <p role="alert">Xərc bölgüsü yekunla uyğun gəlmir. Əməliyyatları qəbzlərlə tutuşdurun.</p>}
    {showTotals && totals.refunded && Number(totals.refunded) > 0 && <p>Geri ödənişlər çıxılıb · {totals.refunded} AZN</p>}
    <div className={styles.filters}>
      <select aria-label="Xərc növü" value={kind} onChange={e => { setKind(e.target.value); setPage(1); }}>
        {kinds.map(item => <option value={item.id} key={item.id}>{item.label}</option>)}
      </select>
      <button type="button" aria-expanded={expanded} aria-controls="cost-search" onClick={() => setExpanded(!expanded)}>
        <SlidersHorizontal size={16}/>Filtr{filtered ? " · aktiv" : ""}
      </button>
      {(kind || filtered) && <button type="button" className={styles.clear} onClick={clear}>Təmizlə</button>}
    </div>
    <div id="cost-search" className={styles.searchFields} hidden={!expanded}>
      <label>Ödəniş nömrəsi<input type="search" value={query} onChange={e => { setQuery(e.target.value); setPage(1); }}/></label>
      <label>Başlanğıc<input type="date" value={from} max={to || undefined} onChange={e => { setFrom(e.target.value); setPage(1); }}/></label>
      <label>Son tarix<input type="date" value={to} min={from || undefined} onChange={e => { setTo(e.target.value); setPage(1); }}/></label>
    </div>
    {invalid ? <p role="alert">Son tarix başlanğıcdan əvvəl ola bilməz.</p> :
      filtered && all && !report ? <p role="alert">Xərc məlumatı natamamdır.</p> :
      loading ? <LoadingSpinner label="Xərclər yüklənir" size="page"/> :
      error ? <div className={styles.error} role="alert">{error} <button type="button" onClick={() => setAttempt(value => value + 1)}>Yenidən cəhd et</button></div> :
      !data?.items.length && (filtered || kind) ? <p role="status">Uyğun əməliyyat tapılmadı.</p> :
      !data?.items.length ? <div className={styles.empty}><ReceiptText size={32}/><h2>Hələ ödəniş yoxdur</h2><p>Elan xidmətləri və biznes paketləri üçün ödənişləriniz burada görünəcək.</p></div> :
      <section aria-label="Əməliyyatlar">{data.items.map(item => {
        const refund = refundLabel(item, all ?? data.items);
        const service = costKeywordLabel(item.keyword);
        return <details key={expenseRowKey(item)} className={styles.row}>
          <summary>
            <span className={styles.identity}>
              <strong>{service}</strong>
              <span>{item.kind === "business" ? "Biznes" : "Elan"} · {(item.paid_at || "—").replace(/^(\d{4})-(\d{2})-(\d{2})/, "$3.$2.$1")}</span>
            </span>
            <span className={styles.amount}>{refund && <small>{refund}</small>}{formatAzn(item.cost)} AZN</span>
            <ChevronDown size={17}/>
          </summary>
          <dl>
            <div><dt>Nə üçün</dt><dd>{item.title || "—"}</dd></div>
            <div><dt>Müddət</dt><dd>{item.days ? item.days + " gün" : "—"}</dd></div>
            <div><dt>Ödəniş mərkəzi</dt><dd>{item.payment_direction || "—"}</dd></div>
            <div><dt>Ödəniş nömrəsi</dt><dd>{/^[A-Za-z0-9]{10,64}$/.test(item.transaction_id)
              ? <Link prefetch={false} href={"/account/costs?payment=" + item.transaction_id} scroll={false}>{item.transaction_id}</Link>
              : item.transaction_id}</dd></div>
            {item.refund_id && <div><dt>Geri ödəniş №</dt><dd>{item.refund_id}</dd></div>}
            {item.original_transaction_id && <div><dt>İlkin əməliyyat</dt><dd><button type="button" onClick={() => {
              setQuery(item.original_transaction_id!); setPage(1); setFrom(""); setTo(""); setExpanded(true);
            }}>{item.original_transaction_id}</button></dd></div>}
          </dl>
        </details>;
      })}</section>}
    {data && !error && !loading && data.meta.last_page > 1 && <nav className={styles.pages} aria-label="Xərc səhifələri">
      <button type="button" disabled={page <= 1} onClick={() => setPage(value => value - 1)}>Əvvəlki</button>
      <span>{data.meta.current_page} / {data.meta.last_page}</span>
      <button type="button" disabled={page >= data.meta.last_page} onClick={() => setPage(value => value + 1)}>Növbəti</button>
    </nav>}
  </div>;
}
