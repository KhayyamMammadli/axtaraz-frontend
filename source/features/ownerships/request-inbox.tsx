import { useEffect, useState } from "react";
import { Check, ChevronDown, Inbox, MessageCircle, Phone, RefreshCw, RotateCcw } from "lucide-react";
import { OwnerPanel, type Management } from "./owner-panel";
import { RequestHistory } from "./request-history";
import { BusinessDialog } from "./business-dialog";
import { businessInbox } from "./business-requests-api";
import { labels, stateOf, type Closed, type Entry } from "./business-requests";
import styles from "./business-requests.module.css";

const states = { open: "Gözləyir", answered: "Cavab verilib", closed: "Bağlı" };
const date = new Intl.DateTimeFormat("de-DE", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Baku" });
type Result = Awaited<ReturnType<typeof businessInbox>>;
type Props = {
  management: Management;
  businessId: number; title: string; demo?: Entry[]; onReply: (id: number, text: string) => void;
  closed: Closed; onToggle: (entry: Entry) => void; close: () => void;
};

function DemoReply({ entry, onReply }: { entry: Entry; onReply: Props["onReply"] }) {
  const [text, setText] = useState("");
  if (entry.reply) return <p className={styles.answer}>{entry.reply}</p>;
  if (entry.kind === "call") return <button type="button" onClick={() => onReply(entry.id, "Zəng edildi")}>
    <Check size={16}/>Zəng edildi</button>;
  return <div className={styles.reply}>
    <label>Qiymət təklifi<textarea value={text} rows={2} maxLength={500} placeholder="Məbləği və şərtləri yazın"
      onChange={event => setText(event.target.value)}/></label>
    <button type="button" disabled={!text.trim()} onClick={() => onReply(entry.id, text.trim())}>Cavabı sına</button>
  </div>;
}

export function RequestInbox({ management, businessId, title, demo, closed, onToggle, onReply, close }: Props) {
  const [tools, setTools] = useState(false);
  const [result, setResult] = useState<Result>();
  const [page, setPage] = useState(1);
  const [attempt, retry] = useState(0);
  const [failed, setFailed] = useState(false);
  const [kind, setKind] = useState("all");
  const [status, setStatus] = useState("all");
  useEffect(() => {
    if (demo) return;
    const controller = new AbortController();
    setFailed(false);
    setResult(undefined);
    void businessInbox(businessId, page, controller.signal).then(rows => {
      if (!controller.signal.aborted) setResult(rows);
    }).catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [businessId, demo, page, attempt]);

  const rows = demo ?? result?.entries;
  const pending = rows?.filter(row => stateOf(row, closed) === "open").length;
  const visible = rows?.filter(row => (kind === "all" || row.kind === kind) &&
    (status === "all" || stateOf(row, closed) === status));
  if (tools) return <OwnerPanel {...management} closed={closed} toggle={onToggle}
    rows={rows?.map(row => row.clientId && row.clientId === management.ownerId ? { ...row, clientId: undefined } : row) ?? []} range={result?.range} failed={failed} close={close} back={() => setTools(false)}/>;
  return <BusinessDialog title="Müştəri müraciətləri" subtitle={title} onClose={close}>
    <div className={styles.inbox}>
      <p className={styles.hint}>{demo ? "Sahibkar görünüşü · Sınaq cavabları göndərilmir." :
        "Hər söhbətin son mesajı görünür. Bağladığınız söhbət yeni mesaj gələndə yenidən açılır."}</p>
      <button type="button" className={styles.tools} onClick={() => setTools(true)}>İdarəetmə</button>
      <div className={styles.counts}>
        {rows && <><span>{rows.length} {demo ? "müraciət" : "söhbət"}</span><strong>{pending} cavab gözləyir</strong></>}
        {!demo && <button type="button" aria-label="Yenilə" onClick={() => retry(n => n + 1)}><RefreshCw size={16}/></button>}
      </div>
      <div className={styles.filters}>
        <select aria-label="Müraciət növü" value={kind} onChange={event => setKind(event.target.value)}>
          <option value="all">Bütün növlər</option>
          {Object.entries(labels).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select>
        <select aria-label="Müraciətin vəziyyəti" value={status} onChange={event => setStatus(event.target.value)}>
          <option value="all">Bütün statuslar</option>
          {Object.entries(states).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select>
      </div>
      {failed ? <p role="alert">Mesajlar açılmadı. Yenidən yoxlayın.</p> : !visible ? <p role="status">Yüklənir…</p> :
        !visible.length && <div className={styles.empty}><Inbox size={24}/>
          {kind === "all" && status === "all" ? "Burada hələ müraciət yoxdur." : "Bu seçimə uyğun müraciət yoxdur."}</div>}
      {visible?.map(entry => {
        const state = stateOf(entry, closed);
        const done = state === "closed";
        return <details className={styles.row} key={entry.id}>
          <summary>
            <div><strong>{labels[entry.kind]}</strong><span data-state={state}>{states[state]}</span></div>
            <div><small>{entry.person}</small>{entry.date && <small>{date.format(entry.date)}</small>}</div>
            <ChevronDown size={17}/>
          </summary>
          <p>{entry.text}</p>
          {!demo && <RequestHistory key={businessId + "-" + entry.id} businessId={businessId} thread={entry.id}/>}
          {demo && <small>Sınaq sorğusu № {entry.id}</small>}
          <div className={styles.actions}>
            {!done && (demo ? <DemoReply entry={entry} onReply={onReply}/> : <>
              {entry.phone && <a href={"tel:" + entry.phone}><Phone size={16}/>Zəng et</a>}
              <a href={"/messages?meta_id=" + entry.id}><MessageCircle size={16}/>Söhbəti aç</a>
            </>)}
            <button type="button" onClick={() => onToggle(entry)}>
              {done ? <RotateCcw size={16}/> : <Check size={16}/>}{done ? "Yenidən aç" : "Müraciəti bağla"}
            </button>
          </div>
        </details>;
      })}
      {result?.range && <div className={styles.actions}>
        <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)}>Geri</button>
        <small>Səhifə {result.range}</small>
        <button type="button" disabled={page >= result.pages} onClick={() => setPage(page + 1)}>İrəli</button>
      </div>}
      {!demo && <p className={styles.hint}>Bağlı statusu yalnız bu brauzerdə saxlanır. Mesaj silinmir.</p>}
    </div>
  </BusinessDialog>;
}
