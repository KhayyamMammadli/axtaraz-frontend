import { useState } from "react";
import { CreditCard, Minus, Plus, Trash2 } from "lucide-react";
import { money } from "./owner-workspace";
import { basketIssue, basketTotal, pay, quantity, refreshBasket, refund } from "./shop-trial";
import { Action, type Controls } from "./shop-controls";
import s from "./owner-workspace.module.css";
import c from "./shop.module.css";

export function Basket({ shop, update, finish, back, branches }: Controls & { branches: boolean; finish: () => void; back: () => void }) {
  const [branch, setBranch] = useState("");
  const [test, setTest] = useState("approved");
  const [failed, setFailed] = useState(false);
  const issue = basketIssue(shop);
  if (!shop.cart.length) return <><p>Səbət boşdur.</p><Action click={back}>Məhsullara bax</Action></>;
  return <>
    {shop.cart.map(line => {
      const stock = shop.products.find(item => item.sku === line.sku)?.stock ?? 0;
      const change = (count: number) => { setFailed(false); update(quantity(shop, line.sku, count)); };
      return <div className={s.card} key={line.sku}>
        <strong>{line.title}</strong>
        <small>{money(line.price)} × {line.count} · Anbarda {stock}</small>
        <div className={c.actions}>
          <div className={c.counter}>
            <button type="button" aria-label="Azalt" disabled={line.count <= 1 || !stock}
              onClick={() => change(Math.min(line.count - 1, stock))}><Minus size={15}/></button>
            <b>{line.count}</b>
            <button type="button" aria-label="Artır" disabled={line.count >= stock} onClick={() => change(line.count + 1)}><Plus size={15}/></button>
          </div>
          <button type="button" aria-label="Səbətdən çıxar" onClick={() => change(0)}><Trash2 size={16}/></button>
        </div>
      </div>;
    })}
    {issue ? <><p role="alert">{issue}</p><Action click={() => update(refreshBasket(shop))}>Səbəti yenilə</Action></> : <>
      <div className={s.inline}><strong>Yekun</strong><strong>{money(basketTotal(shop.cart))}</strong></div>
      {branches && <label>Filial (istəyə görə)<input maxLength={60} placeholder="Məsələn, Nərimanov"
        value={branch} onChange={e => setBranch(e.target.value)}/></label>}
      <label>Sınaq ödənişi<select value={test} onChange={e => { setFailed(false); setTest(e.target.value); }}>
        <option value="approved">Bank təsdiqləyir</option><option value="rejected">Bank imtina edir</option>
      </select></label>
      {failed && <p role="alert">Bank ödənişi qəbul etmədi. Səbət və anbar qalığı dəyişmədi.</p>}
      <Action click={() => {
        if (test === "rejected") return setFailed(true);
        const next = pay(shop, Date.now(), branch);
        if (next !== shop) { update(next); finish(); }
      }}><CreditCard size={18}/>Kartla ödənişi sına</Action>
      <small>Real pul tutulmur. Reklam balansı dəyişmir.</small>
    </>}
  </>;
}

const date = new Intl.DateTimeFormat("de-DE", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Baku" });
export function Payments({ shop, update }: Controls) {
  const [confirm, request] = useState<number>();
  return <>
    {!shop.sales.length && <p>Hələ ödənilmiş məhsul yoxdur.</p>}
    {shop.sales.map(sale => <section className={s.card} key={sale.id}>
      <div className={s.inline}><strong>M-{sale.id}</strong><b role="status">{sale.refunded ? "Pul qaytarıldı" : "Ödəniş təsdiqləndi"}</b></div>
      <small>{date.format(sale.at)} · Kartla sınaq ödənişi</small>
      {sale.lines.map(line => <div key={line.sku} className={s.inline}><span>{line.title} × {line.count}</span><b>{money(line.price * line.count)}</b></div>)}
      <div className={s.inline}><strong>Yekun</strong><strong>{money(sale.total)}</strong></div>
      {sale.refunded ? <small>{date.format(sale.refunded)} · Məhsullar anbara qaytarıldı.</small> :
        confirm === sale.id ? <>
          <p>Məbləğ tam qaytarılacaq və məhsullar yenidən satışa çıxacaq.</p>
          <Action click={() => { update(refund(shop, sale.id, Date.now())); request(undefined); }}>Qaytarmanı təsdiqlə</Action>
          <button type="button" onClick={() => request(undefined)}>İmtina et</button>
        </> : <button type="button" onClick={() => request(sale.id)}>Pulu geri qaytar</button>}
    </section>)}
  </>;
}
