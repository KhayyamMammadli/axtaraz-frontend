"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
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
  listOf, mapNotification, mapSender, mapSenderSummary, notificationsApi, refreshNotificationUnread,
  type NotificationSender, type SenderSummary, type SystemNotification,
} from "./api";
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
            <span className={styles.senderPreview}>{item.title && item.body ? `${item.title} · ${item.body}` : item.title || item.body}</span>
          </span>
          {item.unread > 0 && <span className={styles.badge} aria-label={`${item.unread} oxunmamış bildiriş`}>{badgeCount(item.unread)}</span>}
        </button>
      ))}
      {!loading && !error && !items.length && <p className={styles.empty}>Hələ bildiriş yoxdur</p>}
    </div>
  );
}

/** Read-only thread of one system sender; opening it marks its notifications as seen (the api does it on GET) */
export function NotificationThread({ sender, onBack }: { sender: NotificationSender; onBack: () => void }) {
  const [items, setItems] = useState<SystemNotification[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const container = useRef<HTMLDivElement>(null);
  const olderScroll = useRef<{ height: number; top: number } | null>(null);
  const senderId = sender.id;

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setError("");
    void notificationsApi(`/senders/${senderId}?page=1`, { signal: controller.signal }).then(payload => {
      if (controller.signal.aborted) return;
      const { rows, lastPage: pages } = listOf(payload.data?.notifications ?? payload.data);
      const first = rows.map(mapNotification).filter((item): item is SystemNotification => item !== null).reverse();
      setItems(current => {
        // Keeps what arrived over the socket while the first page was loading
        const known = new Set(first.map(item => item.id));
        return [...first, ...current.filter(item => !known.has(item.id))].sort((a, b) => a.id - b.id);
      });
      setPage(1);
      setLastPage(pages);
      refreshNotificationUnread();
    }).catch(reason => {
      if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Bildirişlər yüklənmədi.");
    }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [senderId, attempt]);

  async function older() {
    if (loading || page >= lastPage) return;
    const next = page + 1;
    setLoading(true);
    try {
      const payload = await notificationsApi(`/senders/${senderId}?page=${next}`);
      const { rows, lastPage: pages } = listOf(payload.data?.notifications ?? payload.data);
      const added = rows.map(mapNotification).filter((item): item is SystemNotification => item !== null).reverse();
      const element = container.current;
      if (element) olderScroll.current = { height: element.scrollHeight, top: element.scrollTop };
      setItems(current => [...added.filter(item => !current.some(existing => existing.id === item.id)), ...current]);
      setPage(next);
      setLastPage(pages);
      refreshNotificationUnread();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Bildirişlər yüklənmədi.");
    } finally {
      setLoading(false);
    }
  }

  // A notification of this sender that arrives while the thread is open is shown and marked as seen at once
  useUserSocketEvent("system-notification", useCallback((detail: UserSocketDetail) => {
    if (mapSender(detail.sender)?.id !== senderId) return;
    const item = mapNotification(detail);
    if (!item) return;
    setItems(current => current.some(existing => existing.id === item.id) ? current : [...current, { ...item, seen: true }]);
    void notificationsApi("/seen", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids: [item.id] }),
    }).then(refreshNotificationUnread).catch(() => {
      // The next opening of the thread marks it.
    });
  }, [senderId]));

  useLayoutEffect(() => {
    const element = container.current;
    if (!element) return;
    const previous = olderScroll.current;
    if (previous) {
      olderScroll.current = null;
      element.scrollTop = previous.top + element.scrollHeight - previous.height;
      return;
    }
    element.scrollTop = element.scrollHeight;
  }, [items.length]);

  return (
    <>
      <header className={chat.chatHeader}>
        <button type="button" className={chat.backButton} onClick={onBack} aria-label="Bildiriş siyahısına qayıt"><ArrowLeft size={21}/></button>
        <SenderAvatar sender={sender} size="header"/>
        <strong>{sender.name}<small style={{ display: "block" }}>Sistem bildirişləri</small></strong>
      </header>
      <div className={chat.chatMessages} ref={container}>
        {loading && <LoadingSpinner label="Bildirişlər yüklənir"/>}
        {error && <p className={styles.listError} role="alert">{error} <button type="button" onClick={() => setAttempt(value => value + 1)}>Yenidən cəhd et</button></p>}
        {page < lastPage && <button type="button" disabled={loading} onClick={() => void older()}>Əvvəlki bildirişləri göstər</button>}
        {items.map(item => (
          <div key={item.id} className={chat.incomingRow}>
            <SenderAvatar sender={sender} size="bubble"/>
            <div className={`${chat.incomingBubble} ${styles.notification}`} style={{ "--sender-color": sender.color } as CSSProperties}>
              {item.title && <b>{item.title}</b>}
              {item.body && <span>{item.body}</span>}
              {item.href && <Link href={item.href} className={styles.notificationLink}>Ətraflı bax</Link>}
              <small>{formatWhen(item.when)}</small>
            </div>
          </div>
        ))}
        {!loading && !error && !items.length && <p className={styles.empty}>Bu göndərəndən bildiriş yoxdur</p>}
      </div>
      <p className={styles.readOnly} role="note"><Info size={15} aria-hidden="true"/>Bu bildirişlərə cavab yazmaq mümkün deyil</p>
    </>
  );
}
