import { useEffect, useState } from "react";
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, ClipboardList, Plus, TicketPercent, UserRound, ChartNoAxesCombined, Files, Languages, Boxes, FileDown, ChartColumn } from "lucide-react";
import type { Listing } from "../listings/data";
import type { Ownership } from "./api";
import { bookingHours } from "./business-schedule";
import { ShopPanel, type ShopPage } from "./shop-panel";
import type { Entry } from "./business-requests";
import { BusinessDialog } from "./business-dialog";
import { money } from "./owner-workspace";
import { BookingForm, Coupons, displayDate, NewSlot } from "./reservation-forms";
import { emptyTrial, examples, kinds, remaining, reserve, starts, states, transition, type Trial } from "./reservation-trial";
import { BusinessFiles } from "./trial-files";
import s from "./owner-workspace.module.css";
import c from "./reservation.module.css";

const pages = { home: "Biznes alətləri", calendar: "İş təqvimi", create: "Yeni vaxt", customer: "Vaxt seçin",
  form: "Qeydiyyat", receipt: "Qeydiyyatım", orders: "Sifarişlər", coupons: "Endirim kodları", files: "Sənədlər və nailiyyətlər" };
type Page = keyof typeof pages;
type Access = (id: number) => boolean;
const stamp = new Intl.DateTimeFormat("de-DE", { timeZone: "Asia/Baku", dateStyle: "short", timeStyle: "short" });
const extras = [
  [70, "sync", "Mağaza qiymətlərini yenilə", "Məhsul kodu ilə qiymətləri tutuşdurun", Boxes],
  [58, "advanced", "Təhlil və dəstək", "Paketə uyğun alətlər və müraciətlər", ChartColumn],
  [59, "inventory", "Məhsullar və anbar", "Excel, qiymətlər, səbət və ödəniş", Boxes],
  [68, "report", "Satışların təhlili", "Xidmətlər, məhsullar və qaytarmalar", ChartNoAxesCombined],
  [56, "reports", "Hesabatlar", "Excel və PDF yüklə", FileDown],
  [42, "languages", "Səhifənin dili", "Azərbaycan, rus və ingilis dilləri", Languages],
] as const;
const links = [
  [49, "calendar", CalendarDays, "Əməkdaşlar və boş vaxtlar"],
  [53, "orders", ClipboardList, "Təsdiq, ləğv və sifarişin tarixçəsi"],
  [29, "coupons", TicketPercent, "Endirim faizi, müddət və istifadə sayı"],
  [24, "files", Files, "Sertifikat, mükafat və PDF faylları"],
] as const;

function Calendar({ trial, business, customer, select }: { business: Ownership; trial: Trial; customer: boolean; select: (id: number) => void }) {
  const [now, setNow] = useState(Date.now);
  const [resource, setResource] = useState("");
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15000);
    return () => window.clearInterval(timer);
  }, []);
  const available = trial.slots.filter(slot => !customer || (starts(slot) > now && !bookingHours(business, slot).issue));
  const names = [...new Set(available.map(s => s.resource))];
  const slots = available.filter(slot => !resource || !names.includes(resource) || slot.resource === resource);
  return <>
    {names.length > 1 && <select aria-label="Əməkdaş və ya yer" value={resource} onChange={e => setResource(e.target.value)}>
      <option value="">Bütün əməkdaşlar və yerlər</option>
      {names.map(item => <option key={item}>{item}</option>)}
    </select>}
    <small>Vaxtlar Bakı saatı ilədir.</small>
    {!slots.length && <p>Hələ uyğun vaxt yoxdur.</p>}
    {slots.map((slot, index) => {
      const free = remaining(trial, slot);
      const past = starts(slot) <= now;
      const { issue } = bookingHours(business, slot);
      return <div key={slot.id}>
        {slot.date !== slots[index - 1]?.date && <h3 className={c.day}>{displayDate(slot.date)}</h3>}
        <button type="button" className={c.slot} disabled={past || !free || !!issue} onClick={() => select(slot.id)}>
          <span className={c.hour}>{slot.time}<small>{slot.minutes} dəq.</small></span>
          <span><strong>{slot.title}</strong><small>{kinds[slot.kind]} · {slot.resource}{slot.branch && " · " + slot.branch}</small>
            <small>{past ? "Vaxtı keçib" : issue ? issue : !free ? "Yer yoxdur" : slot.kind === "meeting" ? "Boşdur" : free + " boş yer"}
              {!past && !issue && !!free && (slot.price ? " · " + money(slot.price) : " · Ödənişsiz")}</small></span>
          <ChevronRight size={16}/>
        </button>
      </div>;
    })}
  </>;
}

function Orders({ trial, change, receipt }: { trial: Trial; change: (data: Trial) => void; receipt?: number }) {
  const [filter, setFilter] = useState("");
  const [confirm, setConfirm] = useState<number>();
  const orders = trial.orders.filter(order => receipt ? order.id === receipt : !filter || order.status === filter);
  return <>
    {!receipt && <select aria-label="Sifarişin vəziyyəti" value={filter} onChange={e => setFilter(e.target.value)}>
      <option value="">Bütün sifarişlər</option>
      {Object.entries(states).map(([id, title]) => <option key={id} value={id}>{title}</option>)}
    </select>}
    {!orders.length && <p>Burada hələ sifariş yoxdur.</p>}
    {orders.map(order => {
      const slot = trial.slots.find(s => s.id === order.slot)!;
      const pending = order.status === "pending";
      const active = pending || order.status === "accepted";
      const move = (status: "accepted" | "done" | "cancelled") => {
        change(transition(trial, order.id, status, Date.now()));
        setConfirm(undefined);
      };
      return <div key={order.id} className={s.card}>
        <div className={s.inline}><strong>№ {order.id} · {order.name}</strong><b role="status">{states[order.status]}</b></div>
        <strong>{slot.title}</strong>
        <p>{displayDate(slot.date)} · {slot.time} · {slot.resource}</p>
        <div className={s.inline}><p>{order.count} nəfər {order.code && "· " + order.code}</p><strong>{money(order.total)}</strong></div>
        {receipt && pending && <p>Yer ayrıldı. Sifariş sahibkarın təsdiqini gözləyir.</p>}
        <details><summary>Tarixçə<ChevronDown size={16}/></summary>
          {order.history.map(entry => <small key={entry.status}>{stamp.format(entry.at)} · {states[entry.status]}</small>)}
        </details>
        {active && (confirm === order.id ? <>
          <p>Yer yenidən açılacaq. Sifariş ləğv edilsin?</p>
          <div className={s.inline}>
            <button type="button" onClick={() => setConfirm(undefined)}>Geri</button>
            <button type="button" className={s.primary} onClick={() => move("cancelled")}>Bəli, ləğv et</button>
          </div>
        </> : <>
          {!receipt && <button type="button" className={s.primary} onClick={() => move(pending ? "accepted" : "done")}>
            {pending ? "Təsdiqlə" : "Xidməti tamamla"}</button>}
          <button type="button" onClick={() => setConfirm(order.id)}>Sifarişi ləğv et</button>
        </>)}
      </div>;
    })}
  </>;
}

export default function ReservationPanel({ business, catalog, has, visible, close, inquiries }: {
  inquiries: Entry[];
  business: Ownership; catalog: Listing[]; has: Access; visible: boolean; close: () => void;
}) {
  const title = business.title;
  const [shop, openShop] = useState<ShopPage>();
  const [trial, save] = useState(emptyTrial);
  const [page, setPage] = useState<Page>("home");
  const [id, setId] = useState<number>();
  const [error, setError] = useState("");
  const [from, setFrom] = useState<Page>("customer");
  const slot = trial.slots.find(item => item.id === id);
  const booking = [49, 50, 51, 52, 53].every(has);
  function go(next: Page) { setError(""); setPage(next); }
  const back = page === "form" ? from : page === "create" ? "calendar" : "home";
  const owner = page === "calendar";
  const empty = !trial.slots.length && !trial.coupons.length;
  const nextSample = () => save(examples(Date.now(), business));
  return <>
    <ShopPanel has={has} inquiries={inquiries} business={business} catalog={catalog} trial={trial} page={visible ? shop : undefined}
      open={openShop} close={() => { openShop(undefined); close(); }}/>
    <BusinessFiles open={visible && page === "files"} has={has} title={title} back={() => go("home")} close={() => { go("home"); close(); }}/>
    {visible && !shop && page !== "files" && <BusinessDialog key={page} title={pages[page]} subtitle={title} onClose={() => { go("home"); close(); }}>
      <div className={s.panel}>
        {page !== "home" && <button type="button" className={s.back} onClick={() => go(back)}><ChevronLeft size={16}/>{pages[back]}</button>}
        {page === "home" && <>
          {booking && <div className={c.hero}>
            <strong>{trial.slots.length ? "Qeydiyyatı müştəri kimi sınayın" : "İlk qeydiyyatı sınayın"}</strong>
            <p>{empty ? "Nümunədə görüş, qrup və masa üçün vaxtlar var. YENI20 kodu ilə 20% endirimi yoxlayın." :
              !trial.slots.length ? "Müştəri qeydiyyatı üçün əvvəlcə vaxt əlavə edin." : "Vaxt seçin, sonra «Sifarişlər»də sahibkar kimi təsdiqləyin."}</p>
            <button className={s.primary} type="button" onClick={() => {
              if (empty) nextSample();
              go(!empty && !trial.slots.length ? "create" : "customer");
            }}><UserRound size={17}/>{empty ? "Nümunə ilə sına" : trial.slots.length ? "Müştəri kimi bax" : "İlk vaxtı əlavə et"}</button>
          </div>}
          <div className={s.menu}>
            {extras.filter(([key, view]) => has(key) || (view === "advanced" && has(71))).map(([key, view, label, detail, Icon]) => {
              const analysisOnly = view === "advanced" && !has(58);
              const name = analysisOnly ? "Təhlil və bağlantılar" : label;
              return <button type="button" key={key} aria-label={name} onClick={() => openShop(view)}>
                <i><Icon size={19}/></i><span>{name}<small>{analysisOnly ? "Müqayisə və hesabatlar" : detail}</small></span><ChevronRight size={16}/>
              </button>;
            })}
            {links.filter(([key]) => has(key)).map(([key, view, Icon, detail]) =>
            <button type="button" key={key} aria-label={pages[view]} onClick={() => go(view)}>
              <i><Icon size={19}/></i><span>{pages[view]}<small>{detail}</small></span><ChevronRight size={16}/>
            </button>)}</div>
        </>}
        {(owner || page === "customer") && <>
          {owner && <button type="button" className={s.primary} onClick={() => go("create")}><Plus size={17}/>Yeni vaxt</button>}
          <Calendar business={business} trial={trial} customer={!owner} select={value => { setId(value); setFrom(page); go("form"); }}/>
        </>}
        {page === "create" && <NewSlot business={business} branches={has(55)} trial={trial} save={next => { save(next); go("calendar"); }}/>}
        {page === "form" && slot && <BookingForm business={business} trial={trial} slot={slot} codes={has(29)} submit={input => {
          const next = reserve(trial, input, Date.now(), business);
          if (typeof next === "string") return setError(next);
          save(next); setId(next.orders[0].id); go("receipt");
        }}/>}
        {(page === "orders" || page === "receipt") && <>
          <Orders trial={trial} change={save} receipt={page === "receipt" ? id : undefined}/>
          {page === "receipt" && <button type="button" className={s.primary} onClick={() => go("orders")}>Sahibkar kimi bax</button>}
        </>}
        {page === "coupons" && <Coupons trial={trial} save={save}/>}
        {error && <p role="alert">{error}</p>}
        <p className={s.notice}>Sınaq rejimi · Məlumatlar yalnız səhifə açıq olduğu müddətdə qalır.</p>
      </div>
    </BusinessDialog>}
  </>;
}
