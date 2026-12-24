import { lazy, Suspense, useState } from "react";
import { ChevronLeft } from "lucide-react";
import { BusinessDialog } from "./business-dialog";
import type { Listing } from "../listings/data";
import type { Ownership } from "./api";
import { money } from "./owner-workspace";
import type { Trial } from "./reservation-trial";
import { bakuDate } from "./business-time";
import type { Entry } from "./business-requests";
import { emptyShop, fromListings, reportRows, salesSummary, type ReportRow } from "./shop-trial";
import { PriceSync } from "./shop-price-sync";
import { Inventory, ImportProducts } from "./shop-inventory";
import { Basket, Payments } from "./shop-checkout";
import { ProfileLanguages, type Languages } from "./shop-profile";
import { ExportButton } from "./shop-controls";
import { excelReport } from "./shop-download";
import s from "./owner-workspace.module.css";
import c from "./shop.module.css";

const AdvancedPanel = lazy(() => import("./advanced-panel"));

const labels = {
  sync: "Mağaza qiymətlərini yenilə",
  inventory: "Məhsullar və anbar", sheet: "Excel-dən əlavə et", basket: "Alış səbəti",
  report: "Satışların təhlili", paid: "Məhsul ödənişləri", reports: "Hesabatlar", languages: "Səhifənin dili",
};
export type ShopPage = keyof typeof labels | "advanced";

function Reports({ rows, title, analysis }: { analysis: boolean; rows: ReportRow[]; title: string }) {
  const [start, from] = useState("");
  const [end, to] = useState("");
  const [branch, select] = useState("");
  const key = (name?: string) => name?.trim().replace(/\s+/g, " ").toLocaleLowerCase("az") || "-";
  const branches = new Map(rows.map(row => [key(row.branch), row.branch || "Filial seçilməyib"]));
  const visible = rows.filter(r => (!start || start <= r.date) && (!end || r.date <= end)
    && (!branch || key(r.branch) === branch));
  const totals = salesSummary(visible);
  const invalid = (start && end && start > end) || start > bakuDate() || end > bakuDate();
  const revenue = visible.reduce((sum, row) => sum + row.amount, 0);
  return <>
    <div className={c.row}>
      <label>Başlanğıc<input type="date" value={start} max={end || bakuDate()} onChange={e => from(e.target.value)}/></label>
      <label>Son gün<input type="date" value={end} min={start} max={bakuDate()} onChange={e => to(e.target.value)}/></label>
    </div>
    {rows.some(row => row.branch) && <label>Filial<select value={branch} onChange={e => select(e.target.value)}>
      <option value="">Bütün filiallar</option>
      {[...branches].map(([id, name]) => <option key={id} value={id}>{name}</option>)}
    </select></label>}
    {invalid ? <p role="alert">Başlanğıc və son tarixi yoxlayın. Gələcək tarixi seçmək olmaz.</p> : <>
    {analysis ? <section className={s.record} aria-live="polite">
      <small>Qaytarmalardan sonra gəlir</small><strong>{money(totals.net)}</strong>
      <div className={s.inline}>Tamamlanan xidmətlər<b>{money(totals.services)}</b></div>
      <div className={s.inline}>Məhsul satışı<b>{money(totals.products)}</b></div>
      <div className={s.inline}>Geri qaytarılıb<b>{money(totals.refunds)}</b></div>
      <small>{totals.sales} satış · {totals.returned} qaytarma · {totals.cancelled} ləğv</small>
      <p>Qaytarılan pul həmin günün gəlirindən çıxılır.</p>
    </section> : <div className={s.record}><small>Sınaq üzrə gəlir</small><strong>{money(revenue)}</strong>
      <p>Tamamlanan xidmətlər və ödənilmiş məhsullar. Geri qaytarmalar çıxılıb.</p></div>}
    {!visible.length ?
      <p>{rows.length ? "Seçiminizə uyğun əməliyyat yoxdur." : "Sınaq sifarişi yaradanda hesabat burada görünəcək."}</p> : <>
      <div className={c.row}>
        <ExportButton run={() => excelReport(visible)}>Excel</ExportButton>
        <ExportButton run={async () => (await import("./shop-pdf")).reportPdf(title, visible)}>PDF</ExportButton>
      </div>
      {visible.map(row => <div key={row.label + row.status} className={s.card}>
        <div className={s.inline}><strong>{row.label} · {row.status}</strong><b>{money(row.amount)}</b></div>
        <small>{row.date} · {row.name}{row.branch && " · " + row.branch}</small>
      </div>)}
    </>}
    </>}
  </>;
}

type Props = { has: (id: number) => boolean; inquiries: Entry[]; business: Ownership; catalog: Listing[]; trial: Trial; page?: ShopPage;
  open: (page?: ShopPage) => void; close: () => void };
export function ShopPanel({ business, catalog, trial, page, open, close, has, inquiries }: Props) {
  const [shop, update] = useState(emptyShop);
  const [drafts, change] = useState<Languages>({});

  const parent = page === "sheet" || page === "basket" ? "inventory" : undefined;
  const back = () => open(parent);
  const controls = { shop, update };
  const title = business.title;
  return <>
    {(has(58) || has(71)) && <Suspense fallback={page === "advanced" ? <small role="status">Yüklənir…</small> : null}>
      <AdvancedPanel business={business} {...controls} visible={page === "advanced"} has={has} title={title} catalog={catalog}
        inquiries={inquiries} trial={trial} back={() => open()} close={close}/>
    </Suspense>}
    {page && page !== "advanced" && <BusinessDialog key={page} title={labels[page]} subtitle={title} onClose={close}>
    <div className={s.panel}>
      <button type="button" className={s.back} onClick={back}><ChevronLeft size={16}/>{parent ? labels[parent] : "Biznes alətləri"}</button>
      {page === "sync" && has(70) && <PriceSync {...controls} offers={fromListings(catalog)}/>}
      {page === "inventory" && <>
        <Inventory {...controls} title={title} offers={fromListings(catalog)} openCart={() => open("basket")} openSheet={() => open("sheet")}/>
        {shop.sales.length > 0 && <button type="button" onClick={() => open("paid")}>Məhsul ödənişləri</button>}
      </>}
      {page === "sheet" && <ImportProducts {...controls} finish={back}/>}
      {page === "basket" && <Basket branches={has(55)} {...controls} back={back} finish={() => open("paid")}/>}
      {page === "paid" && <>
        <div className={c.row}>
          <button type="button" onClick={() => open("inventory")}>Məhsullar</button>
          <button type="button" onClick={() => open("reports")}>Hesabatlar</button>
        </div>
        <Payments {...controls}/>
      </>}
      {((page === "reports" && has(56)) || (page === "report" && has(68))) && <Reports analysis={page === "report"} rows={reportRows(trial, shop)} title={title}/>}
      {page === "languages" && <ProfileLanguages catalog={catalog} source={{ title, address: business.address ?? "",
        slogan: business.slogan ?? "", description: business.description?.replace(/<[^>]*>/g, "").trim() ?? "" }}
        drafts={drafts} change={change}/>}
      <small className={s.notice}>Sınaq rejimi · Səhifəni yeniləyəndə dəyişikliklər silinir.</small>
    </div>
  </BusinessDialog>}
  </>;
}
