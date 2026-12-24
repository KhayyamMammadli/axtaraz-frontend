import { useRef, useState } from "react";
import { FileSpreadsheet, ShoppingBasket, ShoppingCart, Settings2 } from "lucide-react";
import { money } from "./owner-workspace";
import { Action, ExportButton, type Controls } from "./shop-controls";
import { bulkChange, exampleProducts, headers, maxItems, quantity, reviewImport, type Product, type SheetRow } from "./shop-trial";
import { download } from "./shop-download";
import s from "./owner-workspace.module.css";
import c from "./shop.module.css";

export function ImportProducts({ shop, update, finish }: Controls & { finish: () => void }) {
  const [rows, setRows] = useState<SheetRow[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const results = reviewImport(rows, shop.products);
  const errors = results.filter(r => r.errors.length);
  const excess = shop.products.length + rows.length > maxItems;
  const [all, setAll] = useState(false);
  const [correcting, correct] = useState<number[]>([]);
  const input = useRef<HTMLInputElement>(null);
  return <>
    <p>Birinci vərəqdə kod, məhsulun adı, qiymət və say olsun. Nümunəni yükləyib məlumatları dəyişə bilərsiniz.</p>
    <ExportButton run={async () => {
      const { workbook } = await import("./shop-excel");
      download(workbook([headers, ["B100", "Qeyd dəftəri", 4.5, 20], ["B101", "Qələm", 1.25, 35]]), "mehsul-numunesi.xlsx");
    }}>Excel nümunəsi</ExportButton>
    <input ref={input} hidden type="file" accept=".xlsx" onChange={async e => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file) return;
      setBusy(true); setError(""); setRows([]); setAll(false); correct([]);
      try { setRows(await (await import("./shop-excel")).readSheet(file)); }
      catch (e) { setError(e instanceof Error ? e.message : "Fayl oxunmadı."); }
      finally { setBusy(false); }
    }}/>
    <button type="button" disabled={busy} onClick={() => input.current?.click()}><FileSpreadsheet size={17}/>{busy ? "Yoxlanılır…" : "Excel faylı seç"}</button>
    <small>.xlsx · 2 MB-dək · Sınaqda ən çox 500 məhsul</small>
    {error && <p role="alert">{error}</p>}
    {!!rows.length && <>
      <strong role="status">{results.length} sətir · {errors.length ? errors.length + " səhv sətir" : "Hamısı düzgündür"}</strong>
      {excess && <p role="alert">Bu siyahı üçün {maxItems - shop.products.length} məhsul əlavə etmək olar.</p>}
      {results.map(({ line, errors, product }, i) => {
        if (!all && !errors.length && i >= 6 && !correcting.includes(i)) return null;
        return <details key={i} className={s.card}>
          <summary><span>Sətir {line} · {product.title || "Adsız"}
            {errors.length ? <small role="alert">{errors.join(" · ")}</small> :
              <small>{product.sku} · {money(product.price)} · {product.stock} ədəd</small>}
          </span><Settings2 size={16}/></summary>
          {headers.map((h, j) => <label key={h}>{h}<input value={rows[i].cells[j]} maxLength={j === 1 ? 120 : 40}
            inputMode={j === 2 ? "decimal" : j === 3 ? "numeric" : "text"} onChange={e => {
              if (!correcting.includes(i)) correct([...correcting, i]);
              const str = e.target.value;
              const value = j === 2 ? str.replace(/[^0-9,.]/g, "") : j === 3 ? str.replace(/\D/g, "") : str;
              setRows(rows.map((row, index) => index === i ? { ...row, cells: row.cells.map((cell, k) => k === j ? value : cell) } : row));
            }}/></label>)}
        </details>;
      })}
      {!all && rows.length > 6 && <button type="button" onClick={() => setAll(true)}>Bütün sətirlərə bax</button>}
      <Action disabled={excess || !!errors.length} click={() => {
        update({ ...shop, products: [...shop.products, ...results.map(r => r.product)] }); finish();
      }}>{rows.length} məhsulu əlavə et</Action>
    </>}
  </>;
}

type Mode = "stock" | "discount" | "price";
function Bulk({ shop, update, selected, finish }: Controls & { selected: string[]; finish: () => void }) {
  const [mode, setMode] = useState<Mode>("stock");
  const [value, setValue] = useState("");
  const next = bulkChange(shop.products, selected, mode, value);
  const stock = mode === "stock";
  const changed = next?.filter((p, i) => p.price !== shop.products[i].price || p.stock !== shop.products[i].stock);
  return <>
    <label>Dəyişiklik<select value={mode} onChange={e => { setMode(e.target.value as Mode); setValue(""); }}>
      <option value="stock">Anbar qalığı (ədəd)</option><option value="discount">Endirim (%)</option>
      <option value="price">Yeni qiymət (₼)</option>
    </select></label>
    <label>{stock ? "Hər məhsul üçün yeni say" : mode === "price" ? "Hər məhsul üçün qiymət" : "Endirim faizi"}
      <input inputMode={mode === "price" ? "decimal" : "numeric"} value={value} maxLength={mode === "price" ? 9 : 5}
        onChange={e => setValue(e.target.value.replace(mode === "price" ? /[^0-9,.]/g : /\D/g, ""))}/></label>
    {value && !next && <p role="alert">Dəyəri yoxlayın. Qiymət ən azı 0,01 ₼, endirim 1–99% olmalıdır.</p>}
    {changed?.map(item => {
      const old = shop.products.find(p => p.sku === item.sku)!;
      return <div key={item.sku} className={s.record}><strong>{item.title}</strong>
        <p>{stock ? old.stock + " → " + item.stock + " ədəd" : money(old.price) + " → " + money(item.price)}</p></div>;
    })}
    <Action disabled={!changed?.length} click={() => { if (next) { update({ ...shop, products: next }); finish(); } }}>
      {changed?.length ?? 0} məhsulu yenilə</Action>
    <button type="button" onClick={finish}>İmtina et</button>
  </>;
}

export function Inventory({ shop, update, title, offers, openCart, openSheet }: Controls & {
  title: string; offers: Product[]; openCart: () => void; openSheet: () => void;
}) {
  const [selected, select] = useState<string[]>([]);
  const [editing, edit] = useState(false);
  const [search, setSearch] = useState("");
  const products = shop.products;
  const visible = products.filter(item => (item.title + " " + item.sku).toLocaleLowerCase("az").includes(search.trim().toLocaleLowerCase("az")));
  const available = (selected.length ? products.filter(p => selected.includes(p.sku)) : visible).filter(p => p.stock > 0);
  const additions = offers.filter(item => !products.some(p => p.sku === item.sku)).slice(0, maxItems - products.length);
  if (editing) return <Bulk shop={shop} update={update} selected={selected} finish={() => { edit(false); select([]); }}/>;
  if (!products.length) return <>
    <div className={c.hero}><strong>İlk məhsulları seçin</strong><p>Qiyməti dəyişin, səbətə əlavə edin və pulun qaytarılmasını sınayın.</p>
      <Action click={() => update({ ...shop, products: exampleProducts })}><ShoppingBasket size={17}/>Nümunə məhsullarla sına</Action>
    </div>
    {!!additions.length && <><button type="button" onClick={() => update({ ...shop, products: additions })}>Profildən {additions.length} elanı götür</button>
      <small>Qiyməti olan elanların surəti yaradılır. Satış üçün anbar sayını siz qeyd edirsiniz.</small></>}
    <button type="button" onClick={openSheet}><FileSpreadsheet size={17}/>Excel-dən əlavə et</button>
  </>;
  const all = visible.length > 0 && visible.every(p => selected.includes(p.sku));
  return <>
    <div className={c.toolbar}>
      <button type="button" onClick={openSheet}><FileSpreadsheet size={16}/>Excel</button>
      <button type="button" onClick={openCart}><ShoppingCart size={16}/>Səbət · {shop.cart.reduce((n, p) => n + p.count, 0)}</button>
    </div>
    {!!additions.length && <button type="button" onClick={() => update({ ...shop, products: [...products, ...additions] })}>
      Profildən {additions.length} elanı götür
    </button>}
    <input type="search" aria-label="Məhsul axtar" value={search} placeholder="Ad və ya kod" onChange={e => setSearch(e.target.value)}/>
    <label className={s.check}><input type="checkbox" checked={all} disabled={!visible.length} onChange={() => {
      const shown = visible.map(p => p.sku);
      select(all ? selected.filter(id => !shown.includes(id)) : [...new Set([...selected, ...shown])]);
    }}/>Görünənləri seç · {visible.length}</label>
    {!!selected.length && <button type="button" onClick={() => select([])}>Seçimi sil · {selected.length}</button>}
    {!!selected.length && <Action click={() => edit(true)}>{selected.length} məhsulda dəyişiklik et</Action>}
    {available.length > 0 && <ExportButton run={async () => (await import("./shop-pdf")).productPdf(title, available)}>
      PDF kataloq · {available.length} məhsul</ExportButton>}
    <small>{selected.length ? "Seçilmiş məhsullardan" : search.trim() ? "Axtarış nəticələrindən" : "Bütün siyahıdan"} yalnız anbarda olanlar PDF-ə düşür.</small>
    {!visible.length && <p>Uyğun məhsul yoxdur.</p>}
    {visible.map(item => {
      const count = shop.cart.find(line => line.sku === item.sku)?.count ?? 0;
      const marked = selected.includes(item.sku);
      return <section className={c.product} key={item.sku}>
        <label className={s.check}>
          <input type="checkbox" checked={marked} onChange={() => select(marked ? selected.filter(id => id !== item.sku) : [...selected, item.sku])}/>
          {item.image?.match(/^\/(img|images)\//) && <img width="48" height="48" alt="" src={item.image}/>}
          <span>{item.title}<small>{item.sku} · {item.stock ? item.stock + " ədəd" : "Bitib"}</small></span>
        </label>
        <div className={s.inline}>
          <strong>{money(item.price)}</strong>
          <button type="button" disabled={count >= item.stock} onClick={() => update(quantity(shop, item.sku, count + 1))}>
            <ShoppingCart size={16}/>{count ? "Səbətdə · " + count : "Səbətə at"}</button>
        </div>
      </section>;
    })}
  </>;
}
