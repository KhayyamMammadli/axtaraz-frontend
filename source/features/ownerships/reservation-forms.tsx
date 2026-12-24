import { useState } from "react";
import { CalendarPlus, TicketPercent } from "lucide-react";
import { bookingHours, type Business } from "./business-schedule";
import { bakuDate } from "./business-time";
import { amountInCoins, money } from "./owner-workspace";
import { addCoupon, addSlot, afterDays, kinds, quote, remaining, used, type Input, type Kind, type Slot, type Trial } from "./reservation-trial";
import s from "./owner-workspace.module.css";
import c from "./reservation.module.css";

export const displayDate = (day: string) => day.split("-").reverse().join(".");
type Edit = { trial: Trial; save: (trial: Trial) => void };
const digits = (value: string) => value.replace(/\D/g, "");

export function NewSlot({ trial, save, business, branches }: Edit & { business: Business; branches: boolean }) {
  const [date, setDate] = useState(() => afterDays(1, Date.now()));
  const [time, setTime] = useState("10:00");
  const [minutes, setMinutes] = useState(60);
  const hours = bookingHours(business, { date, time, minutes });
  const [kind, setKind] = useState<Kind>("meeting");
  const [error, setError] = useState("");
  const [capacity, setCapacity] = useState("");
  const [price, setPrice] = useState("");
  return <form className={c.form} onSubmit={event => {
    event.preventDefault();
    event.stopPropagation();
    const fields = new FormData(event.currentTarget);
    const get = (field: string) => String(fields.get(field) ?? "");
    const result = addSlot(trial, { kind, title: get("service"), resource: get("resource"),
      date, time, minutes, branch: get("branch").trim(),
      price: price ? amountInCoins(price) ?? -1 : 0, capacity: kind === "meeting" ? 1 : Number(capacity) }, Date.now(), business);
    if (typeof result === "string") setError(result);
    else save(result);
  }}>
    <label>Qeydiyyat növü<select value={kind} onChange={e => setKind(e.target.value as Kind)}>
      {Object.entries(kinds).map(([id, label]) => <option value={id} key={id}>{label}</option>)}
    </select></label>
    <label>Xidmətin adı<input required maxLength={70} name="service" placeholder="Məsələn, fərdi məsləhət"/></label>
    {branches && <label>Filial (istəyə görə)<input name="branch" maxLength={60} placeholder="Məsələn, Nərimanov"/></label>}
    <label>Əməkdaş və ya yer<input name="resource" required maxLength={60} placeholder="Məsələn, Nigar və ya 2-ci zal"/></label>
    <div className={c.pair}>
      <label>Tarix<input name="day" type="date" required min={bakuDate()} value={date} onChange={e => { setDate(e.target.value); setError(""); }}/></label>
      <label>Saat<input name="time" type="time" required value={time} onChange={e => { setTime(e.target.value); setError(""); }}/></label>
    </div>
    {hours.label && <small aria-live="polite">İş saatları · {hours.label}</small>}
    {hours.issue && <p role="alert">{hours.issue}</p>}
    <label>Müddət<select name="duration" value={minutes} onChange={e => { setMinutes(Number(e.target.value)); setError(""); }}>
      {[15, 30, 45, 60, 90, 120, 180].map(n => <option key={n} value={n}>{n} dəqiqə</option>)}
    </select></label>
    {kind !== "meeting" && <label>Yer sayı<input required value={capacity} inputMode="numeric" maxLength={3} placeholder="1–500"
      onChange={e => setCapacity(digits(e.target.value))}/></label>}
    <label>{kind === "table" ? "Masa üçün qiymət" : "Bir nəfər üçün qiymət"} (₼)
      <input inputMode="decimal" placeholder="Ödənişsiz" value={price} maxLength={9} onChange={e => setPrice(e.target.value.replace(/[^0-9.,]/g, ""))}/>
    </label>
    <small>Vaxtlar Bakı saatı ilədir. Eyni əməkdaş və ya yer üçün saatlar üst-üstə düşə bilməz.</small>
    {!hours.issue && error && <p role="alert">{error}</p>}
    <button disabled={!!hours.issue} className={s.primary}><CalendarPlus size={17}/>Vaxt əlavə et</button>
  </form>;
}

export function Coupons({ trial, save }: Edit) {
  const [error, setError] = useState("");
  return <>
    <form className={c.form} onSubmit={event => {
      event.preventDefault();
      event.stopPropagation();
      const fields = new FormData(event.currentTarget);
      const result = addCoupon(trial, { code: String(fields.get("code")), percent: Number(fields.get("percent")),
        limit: Number(fields.get("limit")), expires: String(fields.get("expires")) }, Date.now());
      if (typeof result === "string") return setError(result);
      save(result);
      event.currentTarget.reset();
      setError("");
    }}>
      <label>Endirim kodu<input required name="code" maxLength={20} placeholder="Məsələn, YAY15"/></label>
      <div className={c.pair}>
        <label>Endirim (%)<input required inputMode="numeric" maxLength={3} name="percent" placeholder="15"
          onInput={e => { e.currentTarget.value = digits(e.currentTarget.value); }}/></label>
        <label>İstifadə sayı<input required inputMode="numeric" name="limit" maxLength={4} placeholder="10"
          onInput={e => { e.currentTarget.value = digits(e.currentTarget.value); }}/></label>
      </div>
      <label>Son gün<input type="date" required name="expires" defaultValue={afterDays(7, Date.now())} min={bakuDate()}/></label>
      {error && <p role="alert">{error}</p>}
      <button className={s.primary}><TicketPercent size={17}/>Kod yarat</button>
    </form>
    {trial.coupons.map(item => <div className={s.card} key={item.code}>
      <div className={s.inline}><strong>{item.code}</strong><strong>{item.percent}% endirim</strong></div>
      <small>{used(trial, item.code)} / {item.limit} istifadə · {item.expires < bakuDate() ? "Vaxtı bitib" : displayDate(item.expires) + " daxil"}</small>
    </div>)}
  </>;
}

export function BookingForm({ trial, slot, submit, codes, business }: {
  business: Business;
  trial: Trial; slot: Slot; submit: (input: Input) => void; codes: boolean;
}) {
  const [count, setCount] = useState(1);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [requestId] = useState(() => crypto.randomUUID());
  const input = { name, count, code, slot: slot.id, requestId };
  const total = quote(trial, input, Date.now(), business);
  const free = remaining(trial, slot);
  return <form className={c.form} onSubmit={e => { e.preventDefault(); e.stopPropagation(); submit(input); }}>
    <div className={s.record}>
      <strong>{slot.title}</strong>
      <p>{displayDate(slot.date)} · {slot.time} · {slot.minutes} dəq.</p>
      <p>{slot.resource} · {slot.price ? money(slot.price) + (slot.kind === "table" ? " / masa" : " / nəfər") : "Ödənişsiz"}</p>
    </div>
    <label>Adınız<input value={name} required maxLength={60} autoComplete="off" onChange={e => setName(e.target.value)} placeholder="Sınaq üçün ad yazın"/></label>
    {slot.kind !== "meeting" && <div className={s.inline}><span>Nəfər sayı</span>
      <div className={c.counter}>
        <button type="button" aria-label="Azalt" disabled={count <= 1} onClick={() => setCount(count - 1)}>−</button>
        <b>{count}</b>
        <button type="button" aria-label="Artır" disabled={count >= free} onClick={() => setCount(count + 1)}>+</button>
      </div>
    </div>}
    {slot.kind === "table" && <small>Masa bütöv ayrılır.</small>}
    {codes && !!slot.price && <label>Endirim kodu · İstəyə görə<input value={code} maxLength={20} placeholder="Kodunuz varsa, yazın" onChange={e => setCode(e.target.value)}/></label>}
    {typeof total === "string" ? <p role="alert">{total}</p> : <>
      {total.discount > 0 && <div className={s.inline}><span>Endirim</span><strong>−{money(total.discount)}</strong></div>}
      <div className={s.inline}><strong>Yekun</strong><strong>{money(total.total)}</strong></div>
    </>}
    <button disabled={typeof total === "string" || !name.trim()} className={s.primary}>Qeydiyyatı sına</button>
    <small>Real sifariş və ödəniş olmayacaq.</small>
  </form>;
}
