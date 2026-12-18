"use client";

import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type Dispatch, type SetStateAction } from "react";
import { ArrowLeft, Headset, ImagePlus, Plus, X } from "lucide-react";
import { useSession } from "@/features/auth/session";
import { readDraft, saveDraft } from "@/features/messages/thread-drafts";
import { filterTickets, initialTicketFilters, type TicketFilters } from "./ticket-filters";
import { validTicketId } from "./ticket-link";
import { LoadingSpinner } from "@/components/loading-spinner";
import chat from "@/features/messages/messages.module.css";
import { MessageComposer } from "@/features/messages/message-composer";
import { isSupportedImageFile, messageMediaLimits, type MessageAttachment } from "@/features/messages/media";
import { playMessageSound } from "@/features/messages/notification-sound";
import { loadFilteredPages, readPage } from "@/features/messages/paged-results";
import { badgeCount, formatWhen } from "@/features/realtime/format";
import { userSocketConnected } from "@/features/realtime/user-socket";
import {
  closeTicket, createTicket, mapTicket, mapTicketDetail, maxSupportSubject, maxSupportText, refreshSupportUnread,
  sendTicketMessage, supportApi, supportStatus, statusDate, supportStatusLabels, ticketStatusUpdate,
  type SupportMessage, type SupportStatus, type SupportTicket,
} from "./api";
import { takeSupportDraft } from "./support-tree";
import styles from "./support.module.css";

type Notify = (text: string, kind?: "error" | "success", retry?: boolean) => void;
type View = { kind: "list" } | { kind: "new"; related?: number } | { kind: "ticket"; id: number };

const failure = (reason: unknown, fallback: string) => reason instanceof Error && reason.message ? reason.message : fallback;

function StatusChip({ status }: { status: SupportStatus }) {
  return <span className={styles.status} data-status={status}>{supportStatusLabels[status]}</span>;
}

/**
 * Support area of the messages page (right panel): the customer's tickets, the "Yeni müraciət" form and a ticket
 * thread with a two-way composer. Deep link: /messages?view=support&ticket={id | new}.
 */
export function SupportPanel({ initialTicket, onBack, notify }: {
  initialTicket: number | "new" | null;
  onBack: () => void;
  notify: Notify;
}) {
  const [filters, setFilters] = useState(initialTicketFilters);
  const [view, setView] = useState<View>(
    initialTicket === "new" ? { kind: "new" } : initialTicket ? { kind: "ticket", id: initialTicket } : { kind: "list" });
  const list = () => setView({ kind: "list" });
  const create = () => setView({ kind: "new" });

  if (view.kind === "new") return <TicketForm related={view.related} onBack={list} onCreated={id => setView({ kind: "ticket", id })} notify={notify}/>;
  if (view.kind === "ticket") return <TicketThread key={view.id} ticketId={view.id} onBack={list} onNew={()=>setView({kind:"new",related:view.id})} notify={notify}/>;
  return <TicketList filters={filters} onChange={setFilters} onBack={onBack} onOpen={id => setView({ kind: "ticket", id })} onNew={create}/>;
}

function TicketList({ filters, onChange, onBack, onOpen, onNew }: { filters: TicketFilters; onChange: Dispatch<SetStateAction<TicketFilters>>; onBack: () => void; onOpen: (id: number) => void; onNew: () => void }) {
  const { status, unread, order, page } = filters;
  const update = (change: Partial<TicketFilters>) => onChange({ ...filters, page: 1, ...change });
  const [tickets, setTickets] = useState<SupportTicket[]>([]);

  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState<number>();
  const [complete, setComplete] = useState(false);
  const [pageRange, setPageRange] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const visible = filterTickets(tickets, filters);
  const loadedPage = useRef("");
  const collect = status !== "all" || unread || order !== "default";

  useEffect(() => {
    const controller = new AbortController();
    const key = page + "/" + collect;
    if (loadedPage.current !== key) {
      setLoading(true);
      setError("");
      setTickets([]);
    }
    const load = async (n: number) => {
      const payload = await supportApi(`/tickets?page=${n}`, { signal: controller.signal });
      const data = payload.data?.tickets ?? payload.data;
      return readPage(Array.isArray(data) ? { ...payload, ...(!Array.isArray(payload.data) ? payload.data : {}), data } : data, mapTicket);
    };
    void loadFilteredPages(load, page, collect, controller.signal).then(result => {
      if (controller.signal.aborted) return;
      loadedPage.current = key;
      setTickets(previous => {
        const known = new Map(previous.map(ticket => [ticket.id, ticket]));
        return result.rows.map(ticket => {
          const old = known.get(ticket.id);
          return old ? { ...ticket, ...ticketStatusUpdate(old, ticket) } : ticket;
        });
      });
      setLastPage(result.lastPage);
      setTotal(result.total);
      setComplete(result.complete);
      setPageRange(result.range);
      if (page > result.lastPage) onChange(current => ({ ...current, page: result.lastPage }));
      setError("");
    }).catch(reason => {
      if (!controller.signal.aborted) setError(failure(reason, "Müraciətlər yüklənmədi."));
    }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [page, reload, collect, onChange]);

  useEffect(() => {
    const refresh = () => { if (!document.hidden) setReload(value => value + 1); };
    // Fallback only: with the user socket connected the list follows the support events
    const timer = setInterval(() => { if (!userSocketConnected()) refresh(); }, 30000);
    const events = ["ws:support-message", "ws:support-ticket", "focus"];
    events.forEach(name => window.addEventListener(name, refresh));
    return () => {
      clearInterval(timer);
      events.forEach(name => window.removeEventListener(name, refresh));
    };
  }, []);

  return (
    <>
      <header className={chat.chatHeader}>
        <button type="button" className={chat.backButton} onClick={onBack} aria-label="Mesaj siyahısına qayıt"><ArrowLeft size={21}/></button>
        <span className={styles.supportAvatar} aria-hidden="true"><Headset size={20}/></span>
        <strong>Dəstək<small style={{ display: "block" }}>Müraciətləriniz</small></strong>
        <button type="button" className={styles.newButton} onClick={onNew}><Plus size={17} aria-hidden="true"/>Yeni müraciət</button>
      </header>
      <div className={styles.statusFilter}>
        <span role="status">
        {loading ? "Müraciətlər" : !complete && (collect || total == null) ? (pageRange ? "Səhifə " + pageRange : "Bu səhifədə") + " · " + visible.length : "Müraciətlər · " + (collect ? visible.length : total ?? visible.length)}
        </span>
        {collect && <button type="button" onClick={() => onChange(initialTicketFilters)}>Sıfırla</button>}
        <select aria-label="Müraciətin statusu" value={status} onChange={event => update({ status: event.target.value })}>
          <option value="all">Bütün müraciətlər</option>
          <option value="open">Açıq · cavab gözləyir</option>
          <option value="answered">Cavablandı</option>
          <option value="closed">Bağlı</option>
        </select>
        <select aria-label="Cavab sırası" value={order} onChange={event => update({ order: event.target.value })}>
          <option value="default">Standart sıra</option>
          <option value="newest">Son cavab əvvəl</option>
          <option value="oldest">Ən köhnə cavab əvvəl</option>
        </select>
        <label><input type="checkbox" checked={unread} onChange={event => update({ unread: event.target.checked })}/>Oxunmamış cavablar</label>
      </div>
      <div className={styles.ticketList}>
        {!loading && !error && tickets.length>0 && !visible.length && <p role="status">{complete ? "Uyğun müraciət yoxdur." : "Bu səhifələrdə uyğun müraciət yoxdur."}</p>}
        {loading && <LoadingSpinner label="Müraciətlər yüklənir"/>}
        {error && <p className={styles.error} role="alert">{error} <button type="button" onClick={() => { setError(""); setLoading(true); setReload(value => value + 1); }}>Yenidən cəhd et</button></p>}
        {visible.map(ticket => (
          <button type="button" key={ticket.id} className={styles.ticket} data-unread={ticket.unread > 0} onClick={() => onOpen(ticket.id)}>
            <span className={styles.ticketMain}>
              <strong>#{ticket.id} · {ticket.subject}</strong>
              {ticket.lastReplyAt != null && <small>Son cavab · {formatWhen(ticket.lastReplyAt)}</small>}
              {ticket.replyCount != null && <small>{ticket.replyCount} cavab</small>}
              {ticket.preview && <span className={styles.ticketPreview}>{ticket.preview}</span>}
              <span className={styles.ticketMeta}><StatusChip status={ticket.status}/>
                {ticket.statusChangedAt != null && <time>{formatWhen(ticket.statusChangedAt)}</time>}
              </span>
              {ticket.when != null && <small>Son fəaliyyət · {formatWhen(ticket.when)}</small>}
            </span>
            {ticket.unread > 0 && <span className={styles.badge} aria-label={`${ticket.unread} oxunmamış cavab`}>{badgeCount(ticket.unread)}</span>}
          </button>
        ))}
        {!loading && !error && !tickets.length && (
          <div className={styles.emptyTickets}>
            <span className={styles.supportAvatar} data-size="large" aria-hidden="true"><Headset size={34}/></span>
            <h2>Sizə necə kömək edə bilərik?</h2>
            <p>Sualınızı və ya probleminizi yazın, dəstək komandamız cavablandıracaq.</p>
            <button type="button" className={styles.primary} onClick={onNew}>Yeni müraciət</button>
          </div>
        )}
      </div>
      {lastPage > 1 && (
        <div className={styles.pager}>
          <button type="button" disabled={page <= 1 || loading} onClick={() => update({ page: page - 1 })}>Əvvəlki</button>
          <span>{pageRange && "Qrup "}{page}/{lastPage}</span>
          <button type="button" disabled={page >= lastPage || loading} onClick={() => update({ page: page + 1 })}>Növbəti</button>
        </div>
      )}
    </>
  );
}

function TicketForm({ related, onBack, onCreated, notify }: { related?: number; onBack: () => void; onCreated: (id: number) => void; notify: Notify }) {
  const {customer} = useSession();
  const product = !related && typeof window !== "undefined" ? validTicketId(new URLSearchParams(window.location.search).get("product_id")) : null;
  const profile = !related && !product && typeof window !== "undefined" && new URLSearchParams(window.location.search).get("topic") === "profile";
  const key = customer ? `${customer.id}:support:${related ? "ticket-"+related : profile ? "profile" : "product-"+(product??0)}` : "";
  const [subject, setSubject] = useState(() => readDraft(key+":subject") || (related ? `#${related} müraciətinin davamı · ` : product ? `Elan №${product} · ` : ""));
  const [message, setMessage] = useState(() => readDraft(key));
  // "Operatora bağlan" of the support bot: the picked options fill the subject and the first lines of the message
  useEffect(() => {
    const draft = takeSupportDraft();
    if (!draft) return;
    setSubject(draft.subject);
    setMessage(draft.text);
  }, []);
  const [image, setImage] = useState<{ file: File; url: string } | null>(null);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  useEffect(() => () => { if (image) URL.revokeObjectURL(image.url); }, [image]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (sending) return;
    if (!subject.trim() || !message.trim()) { setError("Mövzunu və mesajı yazın."); return; }
    setSending(true); setError("");
    try {
      const id = await createTicket(subject.trim(), message.trim(), image?.file);
      saveDraft(key,"");saveDraft(key+":subject","");
      notify("Müraciətiniz göndərildi.", "success");
      onCreated(id);
    } catch (reason) {
      setError(failure(reason, "Müraciət göndərilmədi."));
      setSending(false);
    }
  }

  return (
    <>
      <header className={chat.chatHeader}>
        <button type="button" className={styles.back} disabled={sending} onClick={onBack} aria-label="Müraciətlərə qayıt"><ArrowLeft size={21}/></button>
        <strong>Yeni müraciət</strong>
      </header>
      <form className={styles.form} onSubmit={event => void submit(event)} noValidate>
        <label className={styles.field}>
          <span>Mövzu</span>
          <input value={subject} maxLength={maxSupportSubject} disabled={sending} required placeholder="Məsələn: Ödəniş keçmədi" onChange={event => {setSubject(event.target.value);saveDraft(key+":subject",event.target.value);}}/>
        </label>
        <label className={styles.field}>
          <span>Mesaj</span>
          <textarea value={message} rows={6} maxLength={maxSupportText} disabled={sending} required placeholder="Sualınızı və ya probleminizi ətraflı yazın" onChange={event => {setMessage(event.target.value);saveDraft(key,event.target.value);}}/>
        </label>
        <input ref={file} type="file" accept="image/*,.heic,.heif,.avif,.jxl" hidden onChange={event => {
          const selected = event.target.files?.[0];
          event.target.value = "";
          if (!selected) return;
          if (!isSupportedImageFile(selected, messageMediaLimits.image)) { setError("15 MB-dək dəstəklənən şəkil faylı seçin."); return; }
          setError("");
          setImage({ file: selected, url: URL.createObjectURL(selected) });
        }}/>
        <small>Yalnız bir şəkil, 15 MB-dək. Şəxsi məlumatları gizlədin.</small>
        {image ? (
          <div className={styles.attachment}>
            <img src={image.url} alt={image.file.name}/>
            <span>{image.file.name} · {(image.file.size/1048576).toFixed(2)} MB</span>
            <button type="button" disabled={sending} aria-label="Şəkli sil" onClick={() => setImage(null)}><X size={17}/></button>
          </div>
        ) : (
          <button type="button" className={styles.attach} disabled={sending} onClick={() => file.current?.click()}><ImagePlus size={19} aria-hidden="true"/>Şəkil əlavə et (istəyə görə)</button>
        )}
        {error && <p className={styles.error} role="alert">{error}</p>}
        <div className={styles.formActions}>
          <button type="button" disabled={sending} onClick={()=>{saveDraft(key,"");saveDraft(key+":subject","");onBack();}}>Ləğv et</button>
          <button type="submit" className={styles.primary} disabled={sending}>{sending ? "Göndərilir…" : "Göndər"}</button>
        </div>
      </form>
    </>
  );
}

function TicketThread({ ticketId, onBack, onNew, notify }: { ticketId: number; onBack: () => void; onNew: () => void; notify: Notify }) {
  const [ticket, setTicket] = useState<SupportTicket | null>(null);
  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const {customer} = useSession();
  const draftKey = customer ? `${customer.id}:reply:${ticketId}` : "";
  const [text, setText] = useState(()=>readDraft(draftKey));
  const [sending, setSending] = useState(false);
  const [closing, setClosing] = useState(false);
  const loaded = useRef(false);
  const latestId = useRef(0);
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    void supportApi(`/tickets/${ticketId}`, { signal: controller.signal }).then(payload => {
      if (controller.signal.aborted) return;
      const detail = mapTicketDetail(payload.data, ticketId);
      if (detail.ticket?.id !== ticketId) throw new Error("Müraciət cavabı düzgün deyil.");
      const newest = detail.messages.reduce((id, item) => Math.max(id, item.id), 0);
      // With the user socket connected RealtimeBridge already played the sound of the `support-message` event
      if (loaded.current && !userSocketConnected() && detail.messages.some(item => !item.mine && item.id > latestId.current)) playMessageSound("incoming","support");
      latestId.current = newest;
      loaded.current = true;
      const next = detail.ticket;
      setTicket(current => current ? { ...next, ...ticketStatusUpdate(current, next) } : next);
      setMessages(detail.messages);
      setError("");
      // The api marks the staff answers as seen on this request
      refreshSupportUnread();
    }).catch(reason => {
      if (!controller.signal.aborted && !loaded.current) setError(failure(reason, "Müraciət yüklənmədi."));
    }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [ticketId, reload]);

  useEffect(() => {
    const refresh = () => { if (!document.hidden) setReload(value => value + 1); };
    const onMessage = (event: Event) => {
      const detail = event instanceof CustomEvent ? event.detail as { ticket_id?: unknown } | null : null;
      if (Number(detail?.ticket_id) === ticketId) refresh();
    };
    const onTicket = (event: Event) => {
      const detail = event instanceof CustomEvent ? event.detail as { ticket_id?: unknown; status?: unknown } | null : null;
      if (Number(detail?.ticket_id) !== ticketId) return;
      if (detail && ["open", "answered", "closed"].includes(String(detail.status))) {
        setTicket(current => current ? { ...current, ...ticketStatusUpdate(current, { status: supportStatus(detail.status), statusChangedAt: statusDate(detail) }) } : current);
      }
      refresh();
    };
    // Fallback only: with the user socket connected new answers come with the `support-message` event
    const timer = setInterval(() => { if (!userSocketConnected()) refresh(); }, 15000);
    window.addEventListener("ws:support-message", onMessage);
    window.addEventListener("ws:support-ticket", onTicket);
    window.addEventListener("focus", refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener("ws:support-message", onMessage);
      window.removeEventListener("ws:support-ticket", onTicket);
      window.removeEventListener("focus", refresh);
    };
  }, [ticketId]);

  useLayoutEffect(() => {
    const element = container.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [messages.length]);

  async function send(attachment?: MessageAttachment) {
    const value = text.trim();
    if ((!value && !attachment) || sending) return false;
    setSending(true);
    try {
      await sendTicketMessage(ticketId, value, attachment?.file);
      playMessageSound("sent","support");
      saveDraft(draftKey,"");setText("");
      setReload(current => current + 1);
      return true;
    } catch (reason) {
      notify(failure(reason, "Mesaj göndərilmədi."));
      return false;
    } finally {
      setSending(false);
    }
  }

  async function close() {
    if (closing || !window.confirm("Müraciəti bağlamaq istəyirsiniz?")) return;
    setClosing(true);
    try {
      const payload = await closeTicket(ticketId);
      const result = mapTicket(payload.data?.ticket ?? payload.data);
      const statusChangedAt = result?.id === ticketId && result.status === "closed" ? result.statusChangedAt : undefined;
      setTicket(current => current ? { ...current, status: "closed", statusChangedAt } : current);
      notify(typeof payload.message === "string" && payload.message ? payload.message : "Müraciət bağlandı.", "success");
      setReload(current => current + 1);
    } catch (reason) {
      notify(failure(reason, "Müraciət bağlanmadı."));
    } finally {
      setClosing(false);
    }
  }

  const closed = ticket?.status === "closed";

  return (
    <>
      <header className={chat.chatHeader}>
        <button type="button" className={styles.back} disabled={sending} onClick={onBack} aria-label="Müraciətlərə qayıt"><ArrowLeft size={21}/></button>
        <strong className={styles.threadTitle}>
          <span>{ticket?.subject ?? "Müraciət"}</span>
          <small>{ticket && <StatusChip status={ticket.status}/>} #{ticketId}{ticket?.statusChangedAt!=null && <> · {formatWhen(ticket.statusChangedAt)}</>}</small>
        </strong>
        {ticket && !closed && <button type="button" className={styles.closeTicket} disabled={closing || sending} onClick={() => void close()}>Müraciəti bağla</button>}
      </header>
      <div className={chat.chatMessages} ref={container}>
        {loading && <LoadingSpinner label="Müraciət yüklənir"/>}
        {error && <p className={styles.error} role="alert">{error} <button type="button" onClick={() => { setError(""); setLoading(true); setReload(value => value + 1); }}>Yenidən cəhd et</button> <button type="button" onClick={onBack}>Müraciətlərə qayıt</button></p>}
        {messages.map(item => (
          <div key={item.id} className={item.mine ? chat.outgoingRow : chat.incomingRow}>
            {!item.mine && <span className={styles.supportAvatar} data-size="bubble" aria-hidden="true"><Headset size={16}/></span>}
            <div className={item.mine ? chat.outgoingBubble : chat.incomingBubble}>
              {!item.mine && <b className={styles.author}>{item.author || "Dəstək"}</b>}
              {item.images.map(source => (
                <a key={source} className={chat.messageImage} href={source} target="_blank" rel="noopener noreferrer" aria-label="Şəkli yeni pəncərədə aç">
                  <img src={source} alt="Müraciət şəkli" loading="lazy"/>
                </a>
              ))}
              {item.text && <span>{item.text}</span>}
              <small>{formatWhen(item.when)}</small>
            </div>
          </div>
        ))}
      </div>
      {closed
        ? <p className={styles.closedNote} role="status">Bu müraciət bağlanıb. <button type="button" onClick={onNew}>#{ticketId} ilə bağlı yeni müraciət yarat</button></p>
        : ticket && <MessageComposer value={text} onChange={value=>{saveDraft(draftKey,value);setText(value);}} onSend={send} sending={sending} disabled={closing} allowVoice={false} multipleImages={false} ignoreRestriction/>}
    </>
  );
}
