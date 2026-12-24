import { useEffect, useRef, useState } from "react";
import { requestHistory } from "./business-requests-api";
import s from "./business-requests.module.css";

export function RequestHistory({ businessId, thread }: { businessId: number; thread: number }) {
  const [items, setItems] = useState<Awaited<ReturnType<typeof requestHistory>>["items"]>([]);
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  async function load() {
    if (controller.current || !page) return;
    const request = controller.current = new AbortController();
    setBusy(true);
    setFailed(false);
    try {
      const result = await requestHistory(businessId, thread, page, request.signal);
      if (request.signal.aborted) return;
      setItems(previous => [...previous, ...result.items.filter(item => !previous.some(old => old.id === item.id))]);
      setPage(result.more ? page + 1 : 0);
    } catch { if (!request.signal.aborted) setFailed(true); }
    finally { controller.current = null; if (!request.signal.aborted) setBusy(false); }
  }
  return <>
    {items.map(row => <div key={row.id} className={s.answer}>
      <strong>{row.title} · Mesaj № {row.id}</strong><small>{row.time}</small><p>{row.text}</p>
    </div>)}
    {failed ? <p role="alert">Tarixçə açılmadı. Söhbətdən baxa bilərsiniz.</p> :
      !items.length && page !== 1 && <p>Oxunan mesajlarda qiymət və ya geri zəng sorğusu yoxdur.</p>}
    {page === 1 && <small>Tarixçəni açanda mesajlar oxunmuş sayıla bilər.</small>}
    {page > 0 && <div className={s.actions}><button type="button" disabled={busy} onClick={load}>
      {busy ? "Yüklənir…" : failed ? "Yenidən yoxla" : page === 1 ? "Sorğuların tarixçəsi" : "Əvvəlki mesajları yoxla"}
    </button></div>}
  </>;
}
