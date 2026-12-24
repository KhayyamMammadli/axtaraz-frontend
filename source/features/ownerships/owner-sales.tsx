import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { labels, stateOf, type Closed, type Entry } from "./business-requests";
import { amountInCoins, customerGroups, entryKey, lastStep, money, stages, type Stage, type Step, type Workspace } from "./owner-workspace";
import s from "./owner-workspace.module.css";

const stamp = new Intl.DateTimeFormat("de-DE", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Baku" });
type Props = { rows: Entry[]; closed: Closed; work: Workspace; save: (row: Entry, step: Step) => void };
const status = { open: "Gözləyir", answered: "Cavab verilib", closed: "Bağlı" };

function Sale({ row, closed, work, save }: Omit<Props, "rows"> & { row: Entry }) {
  const last = lastStep(work, row);
  const [stage, setStage] = useState<Stage>(last?.stage ?? "new");
  const [note, setNote] = useState("");
  const [amount, setAmount] = useState(last?.amount ? String(last.amount / 100) : "");
  const [source, setSource] = useState(last?.source ?? row.source ?? "");
  const [error, setError] = useState("");
  const history = work.steps[entryKey(row)] ?? [];
  function submit() {
    const coins = stage === "won" ? amountInCoins(amount) : 0;
    if (coins == null || (stage === "won" && !coins)) return setError("Satış məbləğini manatla yazın.");
    if (stage === "lost" && !note.trim()) return setError("İmtina səbəbini qeyd edin.");
    save(row, { stage, amount: coins, at: Date.now(), note: note.trim(), source });
    setError("");
    setNote("");
  }
  return <details className={s.card}>
    <summary><span>{labels[row.kind]} · {row.person}<small>{status[stateOf(row, closed)]} · {stages[last?.stage ?? "new"]}</small></span><ChevronDown size={17}/></summary>
    <p className={s.text}>{row.text}</p>
    <label>Satış mərhələsi<select value={stage} onChange={event => { setStage(event.target.value as Stage); setError(""); }}>
      {Object.entries(stages).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
    </select></label>
    {work.campaigns.length > 0 && <label>Reklam<select value={source} onChange={e => setSource(e.target.value)}>
      <option value="">Mənbə məlum deyil</option>
      {work.campaigns.map(item => <option key={item.name}>{item.name}</option>)}
    </select></label>}
    {stage === "won" && <label>Satış məbləği (₼)<input inputMode="decimal" value={amount} onChange={e => setAmount(e.target.value.replace(/[^\d.,]/g, ""))}/></label>}
    <label>{stage === "lost" ? "İmtina səbəbi" : "Qeyd və növbəti addım"}<textarea rows={2} maxLength={400} value={note} onChange={e => setNote(e.target.value)}/></label>
    {error && <p role="alert">{error}</p>}
    <button type="button" className={s.primary} onClick={submit}>Mərhələni yadda saxla</button>
    {history.length > 0 && <ol className={s.timeline}>
      {history.slice().reverse().map((step, i) => <li key={i}><strong>{stages[step.stage]}{step.amount ? " · " + money(step.amount) : ""}</strong>
        <small>{stamp.format(step.at)}</small>{step.note && <p>{step.note}</p>}</li>)}
    </ol>}
  </details>;
}

export function Sales({ customers, rows, ...props }: Props & { customers: boolean }) {
  const [term, setTerm] = useState("");
  const [filter, setFilter] = useState("all");
  const matching = rows.filter(row => [row.person, row.phone, row.text].some(value =>
    value?.toLocaleLowerCase("az").includes(term.trim().toLocaleLowerCase("az"))));
  const groups = customerGroups(matching);
  const sold = rows.filter(row => lastStep(props.work, row)?.stage === "won");
  const visible = matching.filter(row => filter === "all" || filter === (lastStep(props.work, row)?.stage ?? "new"));
  return <>
    <div className={s.metrics}>
      <span>Müraciət<b>{rows.length}</b></span>
      <span>Müştəri<b>{customerGroups(rows).length}</b></span>
      <span>Satış<b>{sold.length}</b></span>
    </div>
    <input type="search" aria-label="Müştəri axtar" value={term} placeholder="Ad, nömrə və ya müraciət üzrə axtar" onChange={e => setTerm(e.target.value)}/>
    {!customers && <select aria-label="Mərhələyə görə seç" value={filter} onChange={e => setFilter(e.target.value)}>
      <option value="all">Bütün mərhələlər</option>
      {Object.entries(stages).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
    </select>}
    {customers ? groups.map(group => <details className={s.card} key={entryKey(group[0])}>
      <summary><span>{group[0].person}<small>{group.length} müraciət {group[0].phone && "· ••• " + group[0].phone.slice(-4)}</small></span><ChevronDown size={17}/></summary>
      {group.map(row => <div key={entryKey(row)} className={s.record}><strong>{labels[row.kind]} · {stages[lastStep(props.work, row)?.stage ?? "new"]}</strong>
        {row.date && <small>{stamp.format(row.date)}</small>}<p className={s.text}>{row.text}</p></div>)}
    </details>) : visible.map(row => <Sale key={entryKey(row)} {...props} row={row}/>)}
    {!(customers ? groups : visible).length && <p>{rows.length ? "Uyğun müraciət yoxdur." : "Müştəri qiymət soruşanda və ya zəng istəyəndə burada görünəcək."}</p>}
  </>;
}
