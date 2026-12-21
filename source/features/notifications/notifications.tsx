"use client";

import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import {
  ArrowLeft, Bell, Bot, CircleCheck, CreditCard, Gift, Headset, Info, Megaphone, MessageCircle, Package,
  Settings, ShieldCheck, Star, Store, Tag, TriangleAlert, UserRound, Wallet, type LucideIcon,
} from "lucide-react";
import { LoadingSpinner } from "@/components/loading-spinner";
import chat from "@/features/messages/messages.module.css";
import { badgeCount, formatWhen } from "@/features/realtime/format";
import { userSocketConnected, useUserSocketEvent, type UserSocketDetail } from "@/features/realtime/user-socket";
import {
  listOf, mapNotification, mergeNotifications, mapSender, mapSenderSummary, notificationsApi, refreshNotificationUnread,
  type NotificationSender, type SenderSummary, type SystemNotification,
} from "./api";
import { isMuted, muteChannel, type SoundChannel } from "@/features/messages/notification-sound";
import { useSession } from "@/features/auth/session";
import { notificationDay, linkLabel } from "./presentation";
import { visibleUnreadIds, visibleInPanel } from "./visibility";
import styles from "./notifications.module.css";

/** Icon names the panel may store for a sender (message_system_senders.icon); anything else falls back to the bell */
const icons: Record<string, LucideIcon> = {
  bell: Bell, notification: Bell, megaphone: Megaphone, bullhorn: Megaphone, campaign: Megaphone,
  shield: ShieldCheck, "shield-check": ShieldCheck, security: ShieldCheck, info: Info, information: Info,
  gift: Gift, tag: Tag, "credit-card": CreditCard, payment: CreditCard, wallet: Wallet, star: Star,
  package: Package, alert: TriangleAlert, warning: TriangleAlert, "alert-triangle": TriangleAlert, "triangle-alert": TriangleAlert,
  check: CircleCheck, "check-circle": CircleCheck, "circle-check": CircleCheck, user: UserRound, account: UserRound,
  message: MessageCircle, "message-circle": MessageCircle, chat: MessageCircle, bot: Bot, robot: Bot,
  headset: Headset, support: Headset, store: Store, business: Store, settings: Settings, cog: Settings, system: Settings,
};

function iconOf(name: string) {
  const key = name.toLowerCase().replace(/^(?:mdi|lucide|fa|fas|icon)[-: ]+/, "").replace(/[_ ]+/g, "-").replace(/-outline$/, "");
  return icons[key] ?? Bell;
}

export function SenderAvatar({ sender, size = "list" }: { sender: NotificationSender; size?: "list" | "header" | "bubble" }) {
  const [broken, setBroken] = useState(false);
  const Icon = iconOf(sender.icon);
  // An emoji typed as the icon is shown as it is
  const emoji = sender.icon && /[^\x00-\x7f]/.test(sender.icon) && sender.icon.length <= 8 ? sender.icon : "";
  return (
    <span className={styles.avatar} data-size={size} style={{ background: sender.color }} aria-hidden="true">
      {sender.avatar && !broken
        ? <img src={sender.avatar} alt="" onError={() => setBroken(true)}/>
        : emoji || <Icon/>}
    </span>
  );
}

function SoundOptions() {
  const [muted,setMuted] = useState(()=>({system:isMuted("system"),support:isMuted("support")}));
  function toggle(channel: SoundChannel) {
    const next=!muted[channel];
    muteChannel(channel,next);
    setMuted(old=>({...old,[channel]:next}));
  }
  return <details className={styles.soundOptions}><summary>Bildiriş səsləri</summary>
    {(["system","support"] as const).map(key=><label key={key}>
      <input type="checkbox" checked={!muted[key]} onChange={()=>toggle(key)}/>
      {key==="system"?"Sistem":"Dəstək"}
    </label>)}
  </details>;
}

/** Left list of the "Bildirişlər" mode: the system senders with their last notification */
export function NotificationSenders({ selectedId, onOpen }: { selectedId: number | null; onOpen: (sender: NotificationSender) => void }) {
  const [items, setItems] = useState<SenderSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const loaded = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    void notificationsApi("/senders", { signal: controller.signal }).then(payload => {
      if (controller.signal.aborted) return;
      const rows = listOf(payload.data).rows.map(mapSenderSummary).filter((item): item is SenderSummary => item !== null);
      loaded.current = true;
      setItems(rows);
      setError("");
    }).catch(reason => {
      if (!controller.signal.aborted && !loaded.current) setError(reason instanceof Error ? reason.message : "Bildirişlər yüklənmədi.");
    }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [reload]);

  useEffect(() => {
    const refresh = () => { if (!document.hidden) setReload(value => value + 1); };
    // Fallback only: with the user socket connected the list follows the `system-notification` event
    const timer = setInterval(() => { if (!userSocketConnected()) refresh(); }, 30000);
    window.addEventListener("notifications-updated", refresh);
    window.addEventListener("ws:system-notification", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener("notifications-updated", refresh);
      window.removeEventListener("ws:system-notification", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, []);

  return (
    <div className={styles.senderList}>
      <SoundOptions/>
      {loading && <LoadingSpinner label="Bildirişlər yüklənir"/>}
      {error && <p className={styles.listError} role="alert">{error} <button type="button" onClick={() => { setLoading(true); setError(""); setReload(value => value + 1); }}>Yenidən cəhd et</button></p>}
      {items.map(item => (
        <button
          type="button"
          key={item.sender.id}
          className={`${styles.sender} ${selectedId === item.sender.id ? styles.selectedSender : ""}`}
          style={{ "--sender-color": item.sender.color } as CSSProperties}
          data-unread={item.unread > 0}
          aria-current={selectedId === item.sender.id ? "true" : undefined}
          onClick={() => onOpen(item.sender)}
        >
          <SenderAvatar sender={item.sender}/>
          <span className={styles.senderDetails}>
            <span className={styles.senderTop}><strong>{item.sender.name}</strong><time>{formatWhen(item.when, false)}</time></span>
            <span className={styles.senderPreview}>{item.unread>0 && <b>Oxunmamış · </b>}{item.title && item.body ? `${item.title} · ${item.body}` : item.title || item.body}</span>
          </span>
          {item.unread > 0 && <span className={styles.badge} aria-label={`${item.unread} oxunmamış bildiriş`}>{badgeCount(item.unread)}</span>}
        </button>
      ))}
      {!loading && !error && !items.length && <p className={styles.empty}>Hələ bildiriş yoxdur</p>}
    </div>
  );
}

const positions = new Map<string, { top: number; items: SystemNotification[]; page: number; lastPage: number }>();

/** History and live events use the same explicit, per-ID read acknowledgement. */
export function NotificationThread({ sender, onBack }: { sender: NotificationSender; onBack: () => void }) {
  const {customer}=useSession();
  const positionKey = `${customer?.id}:${sender.id}`;
  const [saved] = useState(()=>positions.get(positionKey));
  const [items, setItems] = useState<SystemNotification[]>(saved?.items ?? []);
  const [active,setActive]=useState(()=>typeof document!=="undefined" && !document.hidden);
  const stickToEnd=useRef(!saved);
  const initialPosition=useRef(saved?.top);
  const pendingSeen=useRef(new Set<number>());
  const [seenFailed, setSeenFailed] = useState(false);
  const [seenAttempt, setSeenAttempt] = useState(0);

  useEffect(()=>{
    const update=()=>setActive(!document.hidden);
    update();
    document.addEventListener("visibilitychange",update);
    return ()=>document.removeEventListener("visibilitychange",update);
  },[]);
  const [page, setPage] = useState(saved?.page ?? 1);
  const [lastPage, setLastPage] = useState(saved?.lastPage ?? 1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const container = useRef<HTMLDivElement>(null);
  const olderScroll = useRef<{ height: number; top: number } | null>(null);
  const senderId = sender.id;
  const loadedAttempt=useRef(-1);
  useLayoutEffect(()=>{
    const element=container.current;
    return ()=>{
      if(!element || !items.length) return;
      if (positions.size>=8) positions.delete(positions.keys().next().value!);
      positions.set(positionKey,{top:element.scrollTop,items,page,lastPage});
    };
  },[positionKey,items,page,lastPage]);

  useEffect(() => {
    const controller = new AbortController();
    if (!active || document.hidden || loadedAttempt.current===attempt) return;
    setLoading(true); setError("");
    void notificationsApi(`/senders/${senderId}?page=1`, { signal: controller.signal }).then(payload => {
      if (controller.signal.aborted) return;
      const { rows, lastPage: pages } = listOf(payload.data?.notifications ?? payload.data);
      const first = rows.map(mapNotification).filter((item): item is SystemNotification => item !== null).reverse();
      setItems(current => mergeNotifications(current, first));
      loadedAttempt.current=attempt;
      setPage(old => Math.min(old,pages));
      setLastPage(pages);
      refreshNotificationUnread();
    }).catch(reason => {
      if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Bildirişlər yüklənmədi.");
    }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [senderId, attempt, active]);

  async function older() {
    if (document.hidden || loading || page >= lastPage) return;
    const next = page + 1;
    setLoading(true);
    try {
      const payload = await notificationsApi(`/senders/${senderId}?page=${next}`);
      const { rows, lastPage: pages } = listOf(payload.data?.notifications ?? payload.data);
      const added = rows.map(mapNotification).filter((item): item is SystemNotification => item !== null).reverse();
      const element = container.current;
      if (element && added.some(row => !items.some(existing => existing.id === row.id))) {
        olderScroll.current = { height: element.scrollHeight, top: element.scrollTop };
      }
      setItems(current => mergeNotifications(current, added));
      setPage(next);
      setLastPage(pages);
      refreshNotificationUnread();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Bildirişlər yüklənmədi.");
    } finally {
      setLoading(false);
    }
  }

  // A live delivery is not a read acknowledgement. Only acknowledge visible bubbles.
  useUserSocketEvent("system-notification", useCallback((detail: UserSocketDetail) => {
    if (mapSender(detail.sender)?.id !== senderId) return;
    const item = mapNotification(detail);
    if (!item) return;

    setItems(current => mergeNotifications(current, [item]));
  }, [senderId]));

  useEffect(()=>{
    const root=container.current;
    if (!active || !root || !window.IntersectionObserver) return;
    const unseen = new Set(items.filter(item => !item.seen).map(item => item.id));
    let disposed = false;
    const observer=new IntersectionObserver(entries=>{
      if (disposed || document.hidden || !root.isConnected) return;
      const bounds = root.getBoundingClientRect();
      const ids = visibleUnreadIds(entries.map(entry => ({
        id: Number((entry.target as HTMLElement).dataset.notice),
        visible: entry.isIntersecting && root.contains(entry.target) &&
          visibleInPanel(entry.target.getBoundingClientRect(), bounds, window.innerWidth, window.innerHeight),
        ratio: entry.intersectionRatio,
      })), unseen, pendingSeen.current, document.hidden);
      if (!ids.length) return;
      ids.forEach(id=>pendingSeen.current.add(id));
      void notificationsApi("/seen", {
        method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({ids}),
      }).then(()=>{
        setItems(current=>current.map(item=>ids.includes(item.id)?{...item,seen:true}:item));
        refreshNotificationUnread();
      }).catch(()=>{
        // Re-observe only on a fresh visibility check. Never replay stale IDs.
        if (root.isConnected) setSeenFailed(true);
      }).finally(()=>ids.forEach(id=>pendingSeen.current.delete(id)));
    // The viewport root also clips to scrolling ancestors. A container-only
    // observer can mark an off-screen conversation as read.
    }, { threshold: 0.1 });
    root.querySelectorAll("[data-notice]").forEach(element=>observer.observe(element));
    return ()=>{ disposed = true; observer.disconnect(); };
  },[items,active,seenAttempt]);

  useLayoutEffect(() => {
    const element = container.current;
    if (!element) return;
    const previous = olderScroll.current;
    if (previous) {
      olderScroll.current = null;
      element.scrollTop = previous.top + element.scrollHeight - previous.height;
      return;
    }
    if (initialPosition.current!=null) {
      element.scrollTop=initialPosition.current;
      initialPosition.current=undefined;
    } else if (stickToEnd.current) element.scrollTop = element.scrollHeight;
  }, [items.length]);

  return (
    <>
      <header className={chat.chatHeader}>
        <button type="button" className={chat.backButton} onClick={onBack} aria-label="Bildiriş siyahısına qayıt"><ArrowLeft size={21}/></button>
        <SenderAvatar sender={sender} size="header"/>
        <strong>{sender.name}<small style={{ display: "block" }}>Sistem bildirişləri</small></strong>
      </header>
      <div className={chat.chatMessages} ref={container} onScroll={event=>{const el=event.currentTarget;stickToEnd.current=el.scrollHeight-el.clientHeight-el.scrollTop<44;}}>
        {loading && <LoadingSpinner label="Bildirişlər yüklənir"/>}
        {error && <p className={styles.listError} role="alert">{error} <button type="button" onClick={() => setAttempt(value => value + 1)}>Yenidən cəhd et</button></p>}
        {page < lastPage && <button type="button" disabled={loading} onClick={() => void older()}>Əvvəlki bildirişləri göstər</button>}
        {items.map((item,index) => (
          <Fragment key={item.id}>
          {notificationDay(item.when) && notificationDay(item.when)!==notificationDay(items[index-1]?.when) && <time className={chat.dayLabel}>{notificationDay(item.when)}</time>}
          <div data-notice={item.id} className={chat.incomingRow}>
            <SenderAvatar sender={sender} size="bubble"/>
            <div className={`${chat.incomingBubble} ${styles.notification}`} style={{ "--sender-color": sender.color } as CSSProperties}>
              {item.title && <b>{item.title}</b>}
              {item.body && <span>{item.body}</span>}
              {item.href && <Link prefetch={false} href={item.href} className={styles.notificationLink}>{linkLabel(item.href)}</Link>}
              <small>{formatWhen(item.when)}</small>
            </div>
          </div>
          </Fragment>
        ))}
        {!loading && !error && !items.length && <p className={styles.empty}>Bu göndərəndən bildiriş yoxdur</p>}
      </div>
      {seenFailed && <p className={styles.listError} role="alert">Oxunma vəziyyəti yadda saxlanmadı. <button type="button" onClick={() => {
        setSeenFailed(false);
        setSeenAttempt(value => value + 1);
      }}>Yenidən yoxla</button></p>}
      <p className={styles.readOnly} role="note"><Info size={15} aria-hidden="true"/>Bu bildirişlərə cavab yazmaq mümkün deyil</p>
    </>
  );
}
