import { useRef, useState } from "react";
import { priceReview } from "./price-sync";
import { emptyShop, exampleProducts, headers, type SheetRow, type Product } from "./shop-trial";
import { money } from "./owner-workspace";
import { ExportButton, type Controls } from "./shop-controls";
import { download } from "./shop-download";
import s from "./owner-workspace.module.css";
import c from "./shop.module.css";

type Props = { offers: Product[] } & ( (Controls & {applyListings?: never}) |
  { shop?: never; update?: never; applyListings: (next: Product[]) => boolean } );

export function PriceSync({ shop = emptyShop, update, offers, applyListings }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [rows, setRows] = useState<SheetRow[]>([]);
  const [snapshot,setSnapshot] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, notify] = useState("");
  const [skip, setSkip] = useState<string[]>([]);
  const products = shop.products.length ? shop.products : offers.length ? offers : exampleProducts;
  const preview = priceReview(rows, products, new Set(shop.cart.map(item => item.sku)));
  const changes = new Map(preview.filter(row => !row.issue && !skip.includes(row.sku)).map(row => [row.sku,row.price]));
  function reset(next: SheetRow[]) { setSnapshot(JSON.stringify(products)); setRows(next); setSkip([]); notify(""); }
  function apply() {
    if (!changes.size) return;
    if (snapshot !== JSON.stringify(products)) {
      reset([]);
      return notify("Məhsullar dəyişib. Faylı yenidən yoxlayın.");
    }
    const next = products.map(item => changes.has(item.sku) ? { ...item, price: changes.get(item.sku)! } : item);
    if (applyListings) {
      if (!applyListings(next)) return notify("Siyahı dəyişib. Faylı yenidən yoxlayın.");
      reset([]);
      return notify(changes.size + " sınaq elanının qiyməti yeniləndi.");
    }
    update({ ...shop, products: next });
    reset([]);
    notify(changes.size + " qiymət sınaq anbarında yeniləndi. Saytdakı elanlar dəyişməyib.");
  }
  return <>
    <div className={c.hero}><strong>{products.length} məhsul · Sınaq</strong>
      <p>Excel siyahısını yükləyin, qiymətləri dəyişib geri əlavə edin. Yalnız kodu və adı uyğun gələn məhsullar yenilənir. Say dəyişmir.</p>
      <ExportButton run={async () => {
        const { workbook } = await import("./shop-excel");
        download(workbook([headers, ...products.map(p => [p.sku,p.title,p.price / 100,p.stock])]), "qiymetler.xlsx");
      }}>Siyahını yüklə</ExportButton>
    </div>
    <button type="button" disabled={busy} onClick={() => input.current?.click()}>{busy ? "Oxunur…" : "Excel faylı əlavə et (.xlsx)"}</button>
    <input hidden ref={input} type="file" accept=".xlsx" disabled={busy} onChange={async e => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file) return;
      reset([]); setBusy(true);
      try { reset(await (await import("./shop-excel")).readSheet(file)); }
      catch (error) { notify(error instanceof Error ? error.message : "Fayl oxunmadı."); }
      finally { setBusy(false); }
    }}/>
    <button type="button" disabled={busy} onClick={() => reset(products.slice(0,3).map((p,i) => ({
      line: i + 2, cells: [p.sku, p.title, ((p.price + (i === 0 ? 100 : 0)) / 100).toFixed(2), String(p.stock)]
    })))}>Nümunə ilə yoxla</button>
    {message && <p role="status">{message}</p>}
    {!!rows.length && <><button className={s.primary} type="button" disabled={!changes.size} onClick={apply}>
      {changes.size ? changes.size + " qiyməti yenilə" : "Yenilənəcək qiymət seçilməyib"}</button>
      {preview.map((row,index) => <div key={index} className={s.card}>
        <small>{row.sku} · Sətir {row.line}</small><strong>{row.title}</strong>
        {row.issue ? <p>{row.issue}</p> : <label className={s.check}>
          <input type="checkbox" aria-label={row.sku} checked={!skip.includes(row.sku)}
            onChange={e => setSkip(e.target.checked ? skip.filter(id => id !== row.sku) : [...skip,row.sku])}/>
          {money(row.before!)} → {money(row.price)}
        </label>}
      </div>)}
    </>}
  </>;
}
