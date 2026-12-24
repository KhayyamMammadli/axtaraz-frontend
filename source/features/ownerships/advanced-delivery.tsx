import { useEffect, useState } from "react";
import { bakuDate } from "./business-time";
import { week } from "./business-schedule";
import { displayDate } from "./reservation-forms";
import { money } from "./owner-workspace";
import { excelReport } from "./shop-download";
import { ExportButton } from "./shop-controls";
import { initialDelivery, nextRun, reportPeriod, type Delivery } from "./advanced-analysis";
import type { ReportRow } from "./shop-trial";
import c from "./advanced.module.css";
import s from "./owner-workspace.module.css";

type Props = { saved?: Delivery; save: (value?: Delivery) => void; title: string; rows: ReportRow[] };
export function ReportSchedule({ saved, save, title, rows }: Props) {
  const [edit, editing] = useState(!saved);
  const [draft, set] = useState(saved ?? initialDelivery);
  const settings = edit ? draft : saved ?? initialDelivery;
  const [clock, refresh] = useState(Date.now);
  useEffect(() => {
    const tick = () => refresh(Date.now());
    const interval = window.setInterval(tick, 15000);
    window.addEventListener("focus", tick);
    return () => { window.clearInterval(interval); window.removeEventListener("focus", tick); };
  }, []);
  const branches = Array.from(new Set(rows.flatMap(row => row.branch ? [row.branch] : [])));
  const upcoming = nextRun({ ...settings, enabled: true }, clock);
  const period = upcoming && reportPeriod(settings, upcoming, rows);
  return <>
    <p>Bu sınaqda e-poçt göndərilmir. Növbəti hesabatın vaxtını və ona düşəcək əməliyyatları yoxlaya bilərsiniz.</p>
    {edit ? <form className={c.form} onSubmit={event => {
      event.preventDefault(); event.stopPropagation();
      if (upcoming) { save({ ...draft, email: draft.email.trim() }); editing(false); }
    }}>
      <label>Hesabat<select value={draft.source} onChange={e => set({ ...draft, source: e.target.value as Delivery["source"] })}>
        <option value="all">Bütün satışlar</option><option value="products">Məhsullar</option><option value="services">Xidmətlər</option>
      </select></label>
      <div className={c.pair}>
        <label>Tezlik<select value={draft.frequency} onChange={e => set({ ...draft, frequency: e.target.value as Delivery["frequency"] })}>
          <option value="day">Hər gün</option><option value="week">Hər həftə</option><option value="month">Hər ayın 1-i</option>
        </select></label>
        <label>Bakı vaxtı<input type="time" required value={draft.time} onChange={e => set({ ...draft, time: e.target.value })}/></label>
      </div>
      {draft.frequency === "week" && <label>Həftənin günü<select value={draft.weekday} onChange={e => set({ ...draft, weekday: Number(e.target.value) })}>
        {week.map((day, i) => <option key={day} value={i + 1}>{day}</option>)}
      </select></label>}
      {branches.length > 0 && <label>Filial<select value={draft.branch ?? ""} onChange={e => set({ ...draft, branch: e.target.value })}>
        <option value="">Bütün filiallar</option>
        {branches.map(branch => <option key={branch}>{branch}</option>)}
      </select></label>}
      <label>E-poçt<input required type="email" maxLength={160} placeholder="ad@example.com" autoComplete="off" value={draft.email}
        onChange={e => set({ ...draft, email: e.target.value })}/></label>
      <label>Fayl növü<select value={draft.format} onChange={e => set({ ...draft, format: e.target.value as Delivery["format"] })}>
        <option value="pdf">PDF</option><option value="excel">Excel</option>
      </select></label>
      <button className={s.primary} disabled={!upcoming}>Cədvəli yadda saxla</button>
      {saved && <button type="button" onClick={() => editing(false)}>İmtina et</button>}
    </form> : saved && <>
      <div className={s.record}><strong>{saved.email}</strong><p>{({ all: "Bütün satışlar", products: "Məhsullar", services: "Xidmətlər" })[saved.source]} · {saved.format.toUpperCase()}{saved.branch && " · " + saved.branch}</p>
        <p>{saved.frequency === "week" ? "Hər həftə · " + week[saved.weekday - 1] : saved.frequency === "month" ? "Hər ayın 1-i" : "Hər gün"} · {saved.time}</p>
      </div>
      <div className={c.pair}>
        <button type="button" onClick={() => { set(saved); editing(true); }}>Dəyiş</button>
        <button type="button" onClick={() => save({ ...saved, enabled: !saved.enabled })}>{saved.enabled ? "Dayandır" : "Bərpa et"}</button>
      </div>
    </>}
    {!settings.enabled ? <p role="status">Cədvəl dayandırılıb.</p> : !!upcoming && !!period &&
      <div className={c.summary} role="status">
        <small>Növbəti hesabat · Bakı vaxtı</small><strong>{displayDate(bakuDate(upcoming))} · {settings.time}</strong>
        <small>Hesabat dövrü</small><strong>{displayDate(period.from)}{period.end !== period.from && " – " + displayDate(period.end)}</strong>
        {period.end >= bakuDate(clock) && <small>Dövr hələ bitməyib. Önbaxışda yalnız indiyədək qeydə alınan əməliyyatlar var.</small>}
        <p>{period.rows.length} əməliyyat · {money(period.revenue)}</p>
        <ExportButton run={async () => settings.format === "excel" ? excelReport(period.rows) :
          (await import("./shop-pdf")).reportPdf(title, period.rows)}>Önbaxışı yüklə</ExportButton>
      </div>}
    {!edit && <button type="button" onClick={() => { save(undefined); set(initialDelivery); editing(true); }}>Cədvəli sil</button>}
  </>;
}
