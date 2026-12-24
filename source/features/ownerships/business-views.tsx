import { useEffect, useMemo, useState } from "react";
import { ChevronRight, Eye } from "lucide-react";
import { accountSignal } from "../auth/account-scope";
import { validCount } from "./profile-metrics-counts";
import { BusinessDialog } from "./business-dialog";
import { ownerListingViews, type InventoryReference, type ViewRow } from "./owner-listing-views";
import type { businessViews } from "./profile-metrics-counts";
import styles from "./business-views.module.css";

type Props = {
  businessId: number;
  name: string;
  counts: ReturnType<typeof businessViews>;
  inventory: InventoryReference[];
  expected?: number;
};

const format = (n: number | null) => n === null ? "—" : n.toLocaleString("az-AZ");

function ListingBreakdown({ businessId, inventory, counts, expected }: Props) {
  const [rows, setRows] = useState<ViewRow[]>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [query, setQuery] = useState("");
  useEffect(() => {
    if (expected === 0 && !inventory.length) {
      setRows([]);
      return;
    }
    const controller = new AbortController();
    const scope = AbortSignal.any([controller.signal, accountSignal()]);
    const signal = AbortSignal.any([scope, AbortSignal.timeout(30000)]);
    // Defer until the panel is mounted. A cancelled mount must not start an account request.
    const start = window.setTimeout(() => {
      if (scope.aborted) return;
      ownerListingViews(businessId, inventory, signal).then(result => {
        if (!scope.aborted) setRows(result);
      }).catch(() => { if (!scope.aborted) setFailed(true); });
    }, 0);
    return () => { window.clearTimeout(start); controller.abort(); };
  }, [businessId, inventory, expected, attempt]);

  const term = query.trim().toLocaleLowerCase("az");
  const visible = useMemo(() => rows?.filter(row => row.title.toLocaleLowerCase("az").includes(term)
    || String(row.id).includes(term)), [term, rows]);
  if (failed) return <p className={styles.note} role="alert">Elanların baxışları yüklənmədi. <button type="button"
    onClick={() => { setFailed(false); setAttempt(current => current + 1); }}>Yenidən yoxla</button></p>;
  if (!rows) return <p role="status" className={styles.note}>Elanların baxışları yüklənir…</p>;
  if (!rows.length) return <p className={styles.note}>{counts.listingViews || expected
    ? "Elanlar üzrə bölgü hazırda əlçatan deyil." : "Aktiv elan yoxdur."}</p>;

  const highest = rows[0].views ?? 0;
  const missing = rows.some(row => row.views === null) || (expected != null && rows.length !== expected);
  const activeSum = missing ? null : validCount(rows.reduce((total, row) => total + (row.views ?? 0), 0));
  const differs = counts.listingViews !== null && activeSum !== counts.listingViews;
  return <>
    <h3>Aktiv elanlar <span>{rows.length}</span></h3>
    {activeSum !== null && (differs || counts.listingViews === null) && expected === rows.length &&
      <p className={styles.note}>Aktiv elanlara {format(activeSum)} baxış</p>}
    {rows.length > 5 && <input type="search" aria-label="Elanın adı və ya nömrəsi" placeholder="Elanın adı və ya nömrəsi"
      value={query} onChange={event => setQuery(event.currentTarget.value)}/>}
    {missing ? <p className={styles.note}>Elan siyahısı və ya baxış sayı tam deyil.</p>
      : differs && <p className={styles.note}>Aktiv elanların baxış cəmi ümumi göstəricidən fərqlənir.</p>}
    {!visible?.length && <p role="status" className={styles.note}>Uyğun elan tapılmadı.</p>}
    <ol>{visible?.map(row => <li key={row.id}>
      <div><span>{row.title}</span><small>№{row.id}</small></div>
      <strong>{format(row.views)}<span className="sr-only">{row.views === null ? "məlumat yoxdur" : " baxış"}</span></strong>
      {row.views !== null && <div className={styles.track} aria-hidden="true">
        <i style={{ width: (highest ? row.views / highest * 100 : 0) + "%" }}/>
      </div>}
    </li>)}</ol>
  </>;
}

export function OwnerViews({ label, ...props }: Props & { label: string }) {
  const [open, setOpen] = useState(false);
  const { views, listingViews, totalViews } = props.counts;
  return <>
    <button type="button" className={styles.trigger} aria-haspopup="dialog" aria-expanded={open}
      aria-label={label + " baxış · Baxış bölgüsünü aç"} onClick={() => setOpen(true)}>
      <Eye size={16} aria-hidden="true"/>{label}<ChevronRight size={14} aria-hidden="true"/>
    </button>
    {open && <BusinessDialog title="Baxışların bölgüsü" subtitle={props.name} onClose={() => setOpen(false)}>
      <div className={styles.panel}>
        <div className={styles.summary}>
          <span>{totalViews !== null ? "Ümumi baxış" : views !== null ? "Profilə baxış" : listingViews !== null ? "Elanlara baxış" : "Baxışlar"}</span>
          <strong>{format(totalViews ?? views ?? listingViews)}</strong>
          {totalViews !== null && totalViews > 0 && views !== null && <div className={styles.bar} aria-hidden="true">
            <i style={{ width: (views / totalViews * 100) + "%" }}/>
          </div>}
          <dl>
            <div><dt>Biznes profilinə</dt><dd>{format(views)}</dd></div>
            <div><dt>Elanlara</dt><dd>{format(listingViews)}</dd></div>
          </dl>
          {totalViews === null && <p>Hər iki say məlum olduqda cəm görünəcək.</p>}
        </div>
        <ListingBreakdown {...props}/>
      </div>
    </BusinessDialog>}
  </>;
}
