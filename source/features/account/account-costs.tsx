"use client";

import { useEffect, useState } from "react";
import { Megaphone, ReceiptText, Store, Wallet } from "lucide-react";
import { LoadingSpinner } from "@/components/loading-spinner";
import { formatAzn } from "@/features/payments/api";
import styles from "./account-costs.module.css";

type Cost = {
  id: string; kind: "user" | "business"; keyword: string; title: string | null; cost: string; days: number | null;
  transaction_id: string; payment_direction: string; paid_at: string;
};
type Costs = { items: Cost[]; totals: { total: string; user: string; business: string; count: number }; meta: { current_page: number; last_page: number; total: number } };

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
  const [kind, setKind] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Costs | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setError("");
    const params = new URLSearchParams({ ...(kind ? { kind } : {}), ...(page > 1 ? { page: String(page) } : {}) });
    fetch(`/api/my/costs${params.size ? `?${params}` : ""}`, { cache: "no-store", signal: controller.signal }).then(async response => {
      const payload = await response.json();
      if (!response.ok || !Array.isArray(payload.data?.items)) throw new Error(payload.message || "Xərclər yüklənmədi.");
      if (!controller.signal.aborted) setData(payload.data);
    }).catch(reason => { if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Xərclər yüklənmədi."); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [kind, page, attempt]);

  const totals = data?.totals;
  return <div className={styles.panel} aria-busy={loading}>
    <div className={styles.cards}>
      <div className={`${styles.card} ${styles.total}`}><span><Wallet size={20}/></span><small>Ümumi xərc</small><strong>{formatAzn(totals?.total ?? "0.00")} AZN</strong><em>{totals?.count ?? 0} ödəniş</em></div>
      <div className={styles.card}><span><Megaphone size={20}/></span><small>Elan xidmətləri</small><strong>{formatAzn(totals?.user ?? "0.00")} AZN</strong><em>VIP, Premium, Təcili</em></div>
      <div className={styles.card}><span><Store size={20}/></span><small>Biznes paketləri</small><strong>{formatAzn(totals?.business ?? "0.00")} AZN</strong><em>Bizneslərimin ödənişləri</em></div>
    </div>
    <div className={styles.filters} role="group" aria-label="Xərc növü">{kinds.map(item => <button type="button" key={item.id} aria-pressed={kind === item.id} className={kind === item.id ? styles.active : ""} onClick={() => { setKind(item.id); setPage(1); }}>{item.label}</button>)}</div>
    {loading && !data ? <LoadingSpinner label="Xərclər yüklənir" size="page"/> : error ? <p className={styles.error} role="alert">{error} <button type="button" onClick={() => setAttempt(value => value + 1)}>Yenidən cəhd et</button></p> : !data?.items.length ? <div className={styles.empty}><ReceiptText size={36}/><h2>Hələ ödəniş yoxdur</h2><p>Elan xidmətləri və biznes paketləri üçün etdiyiniz ödənişlər burada görünəcək.</p></div> : <div className={styles.tableWrap}><table className={styles.table}>
      <caption className="sr-only">Xərclərim</caption>
      <thead><tr><th scope="col">Tarix</th><th scope="col">Növ</th><th scope="col">Xidmət</th><th scope="col">Nə üçün</th><th scope="col">Müddət</th><th scope="col">Ödəniş nömrəsi</th><th scope="col">Ödəniş mərkəzi</th><th scope="col">Məbləğ</th></tr></thead>
      <tbody>{data.items.map(item => <tr key={item.id}>
        <td className={styles.date}>{item.paid_at}</td>
        <td><span className={`${styles.kind} ${item.kind === "business" ? styles.business : styles.user}`}>{item.kind === "business" ? <Store size={13}/> : <Megaphone size={13}/>}{item.kind === "business" ? "Biznes" : "Elan"}</span></td>
        <td><strong>{costKeywordLabel(item.keyword)}</strong></td>
        <td className={styles.title}>{item.title || "—"}</td>
        <td>{item.days ? `${item.days} gün` : "—"}</td>
        <td className={styles.mono}>{item.transaction_id}</td>
        <td>{item.payment_direction}</td>
        <td className={styles.cost}>{formatAzn(item.cost)} AZN</td>
      </tr>)}</tbody>
    </table></div>}
    {data && data.meta.last_page > 1 && <nav className={styles.pages} aria-label="Xərc səhifələri"><button type="button" disabled={page <= 1 || loading} onClick={() => setPage(value => value - 1)}>Əvvəlki</button><span>{data.meta.current_page} / {data.meta.last_page}</span><button type="button" disabled={page >= data.meta.last_page || loading} onClick={() => setPage(value => value + 1)}>Növbəti</button></nav>}
  </div>;
}
