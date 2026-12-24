import { useRef, useState } from "react";
import { Download, FileUp } from "lucide-react";
import { type Mapping, type Mode, type Source, type Transfer, sheetKeys, exampleFile, maxSourceBytes, parseFile, preview, unsent, lastStockChange } from "./advanced-bridge";
import type { Controls } from "./shop-controls";
import s from "./owner-workspace.module.css";
import c from "./advanced.module.css";

function downloadJson(rows: object[], file: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([JSON.stringify(rows, null, 2)], { type: "application/json" }));
  link.download = file + ".json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

const fields: Record<keyof Mapping, string> = {
  sku: "Məhsul kodu", title: "Məhsulun adı", price: "Qiymət (₼)", stock: "Anbar sayı", approval: "Təsdiq sahəsi",
};

export type Rules = { mapping: Mapping; accepted: string };
export function DataRules({ shop, update, mode, rules, saveRules, stamps, onStock }: Controls & {
  mode: Mode; stamps?: ReadonlyMap<string, number>; onStock?: (values: Map<string, number>) => void; rules?: Rules; saveRules?: (rules: Rules) => void;
}) {
  const stock = mode === "stock";
  const [mapping, setMap] = useState(sheetKeys);
  const [approved, accept] = useState("təsdiq");
  const [rows, setRows] = useState<Source[]>([]);
  const [notice, info] = useState("");
  const [loading, wait] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const columns = Array.from(new Set(rows.flatMap(Object.keys)));
  const result = rows.length ? preview(rows, mapping, approved, shop.products, mode, stamps) : undefined;
  const sample = stock ? shop.products.map((row, i) => ({ kod: row.sku, say: i ? row.stock : row.stock + 2, yenilenib: new Date().toISOString(), status: "təsdiq" })) : exampleFile;
  function load(data: Source[], example = false) {
    setRows(data); info("");
    setMap(example ? sheetKeys : rules?.mapping ?? sheetKeys);
    accept(example ? "təsdiq" : rules?.accepted ?? "təsdiq");
  }
  return <>
    <p>{stock ? "Anbar proqramındakı sayla sınaq siyahısını tutuşdurun. Yalnız eyni kodlu malların sayı yenilənir." :
      "Öz proqramınızdakı sahələri seçin. Yalnız təsdiqlənmiş məhsullar sınaq siyahısına əlavə olunur."}</p>
    {stock && <small>Satışdan və ya yeniləmədən sonra faylda «yenilenib» sahəsi olmalıdır. Nümunədə tarix və saatın yazılışına baxın.</small>}
    {rules && <small>Növbəti fayl üçün saxlanmış qayda · {rules.mapping.approval} = {rules.accepted}</small>}
    {stock && !shop.products.length && <p>Əvvəl «Məlumat ötürmə» bölməsində nümunəni əlavə edin və ya «Məhsullar və anbar»dan məhsul seçin.</p>}
    {!!sample.length && <div className={c.pair}>
      <button type="button" disabled={loading} onClick={() => load(sample, true)}>Nümunəni aç</button>
      <button type="button" onClick={() => downloadJson(sample, stock ? "anbar" : "mehsullar")}><Download size={16}/>Nümunə</button>
    </div>}
    <input type="file" ref={input} hidden accept=".json,application/json" onChange={async event => {
      const file = event.target.files?.[0]; event.target.value = "";
      if (!file) return;
      load([]); wait(true);
      try {
        if (file.size > maxSourceBytes || !/\.json$/i.test(file.name)) throw new Error();
        load(parseFile(await file.text()));
      } catch { info("JSON faylını yoxlayın. Nümunədəki kimi 1–500 sətir, ən çox 1 MB olmalıdır."); }
      finally { wait(false); }
    }}/>
    <button disabled={loading} type="button" onClick={() => input.current?.click()}><FileUp size={16}/>JSON faylı seç</button>
    {!!rows.length && <>
      <div className={c.pair}>
        {(Object.keys(fields) as (keyof Mapping)[]).filter(key => !stock || (key !== "price" && key !== "title")).map(key =>
          <label key={key}>{fields[key]}<select value={columns.includes(mapping[key]) ? mapping[key] : ""} onChange={e => {
            info(""); setMap({ ...mapping, [key]: e.target.value });
          }}>
            <option value="">Seçin</option>
            {columns.map(column => <option key={column} value={column}>{column}</option>)}
          </select></label>)}
        <label>Təsdiq dəyəri<input maxLength={80} value={approved} onChange={e => { info(""); accept(e.target.value); }}/></label>
      </div>
      {!result ? <p role="alert">Hər sahəyə ayrı sütun seçin və təsdiq dəyərini yazın.</p> : <>
        {saveRules && <button type="button" onClick={() => {
          saveRules({ mapping, accepted: approved.trim() }); info("Qayda bu səhifədə saxlanıldı.");
        }}>Qaydanı yadda saxla</button>}
        <strong>{result.count} dəyişiklik · {rows.length - result.count} sətir ötürülmür</strong>
        <div className={c.log}>{result.results.map(({ sku, note }, i) =>
          <div key={i}><b>{sku || "Sətir " + (i + 1)}</b><small>{note}</small></div>)}</div>
        <button type="button" className={s.primary} disabled={!result.count} onClick={() => {
          if (stock) onStock?.(result.revisions);
          update({ ...shop, products: result.products });
          info(result.count + (stock ? " məhsulun sayı yeniləndi." : " məhsul əlavə edildi."));
        }}>{stock ? "Anbarı yenilə" : "Seçilənləri əlavə et"}</button>
      </>}
    </>}
    {notice && <p role="status">{notice}</p>}
  </>;
}

export type StockRules = { stamps: Map<string, number>; rules?: Rules };
type Props = Controls & { stock: StockRules; setStock: (value: StockRules) => void; events: Transfer[]; ledger: Transfer[]; save: (events: Transfer[]) => void };
export function Connections({ events, ledger, save, stock, setStock, ...controls }: Props) {
  const [tab, choose] = useState<"stock" | "out">("stock");
  const [test, setTest] = useState(false);
  const [failed, setFailed] = useState(false);
  const sample: Transfer[] = [{ id: "TEST-M1", target: "Anbar", summary: "Nümunə satış · T-101 × 1" },
    { id: "TEST-Q1", target: "Müştərilər", summary: "Nümunə qiymət sorğusu" }];
  const queue = unsent(test ? [...events, ...sample] : events, ledger);
  return <>
    <div className={c.switcher}>
      <button type="button" aria-pressed={tab === "stock"} onClick={() => choose("stock")}>Anbar qalığı</button>
      <button type="button" aria-pressed={tab === "out"} onClick={() => choose("out")}>Satış və müraciət</button>
    </div>
    {tab === "stock" ? <DataRules {...controls} mode="stock" rules={stock.rules}
      saveRules={rules => setStock({ ...stock, rules })} stamps={lastStockChange(controls.shop, stock.stamps)}
      onStock={stamps => setStock({ ...stock, stamps })}/> : <>
      <p>Sınaq satışları anbara, qeydiyyatlar və sorğular müştəri proqramına yönəlir. Ad və əlaqə məlumatı ötürülmür.</p>
      {!test && !ledger.some(e => e.id.startsWith("TEST-")) && <button type="button" onClick={() => setTest(true)}>Nümunə əlavə et</button>}
      <strong role="status">Gözləyir · {queue.length}</strong>
      {!!queue.length && <>
        <div className={c.log}>{queue.map(item => <div key={item.id}><b>{item.target}</b><small>{item.summary}</small></div>)}</div>
        <label className={s.check}><input type="checkbox" checked={failed} onChange={e => setFailed(e.target.checked)}/>Bağlantı xətasını sına</label>
        {failed && <p role="alert">Bağlantı yoxdur. Məlumat növbədə qalır. Yenidən sınamaq üçün işarəni götürün.</p>}
        <button type="button" className={s.primary} disabled={failed} onClick={() => save([...ledger, ...queue])}>Ötürməni sına</button>
      </>}
      <strong>Sınaqda ötürülüb · {ledger.length}</strong>
      {!!ledger.length && <>
        <div className={c.log}>{ledger.map(item => <div key={item.id}><b>{item.target} · {item.id}</b><small>{item.summary}</small></div>)}</div>
        <button type="button" onClick={() => downloadJson(ledger, "sinaq-oturmeleri")}><Download size={16}/>Qeydləri yüklə</button>
      </>}
    </>}
  </>;
}
