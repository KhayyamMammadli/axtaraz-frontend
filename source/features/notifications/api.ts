import { ticketLink, validTicketId } from "@/features/support/ticket-link";
import { proxyRequest, safeImage } from "@/features/messages/api";
import { toMillis } from "@/features/realtime/penalty";
import { safeColor } from "@/features/realtime/format";

/** A system sender of one-way notifications (message_system_senders) */
export type NotificationSender = { id: number; key: string; name: string; icon: string; color: string; avatar: string | null };
export type SenderSummary = { sender: NotificationSender; title: string; body: string; when: unknown; unread: number };
export type SystemNotification = { id: number; title: string; body: string; when: unknown; seen: boolean; href: string | null };

export function notificationsApi(path: string, init?: RequestInit) {
  return proxyRequest("/api/my/notifications", path, init, "Bildiriş sorğusu alınmadı.");
}

const text = (value: unknown) => typeof value === "string" ? value : "";
const count = (value: unknown) => { const number = Number(value); return Number.isFinite(number) && number > 0 ? Math.floor(number) : 0; };

export function mapSender(value: unknown): NotificationSender | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Record<string, unknown>;
  const id = Number(item.id);
  if (!Number.isSafeInteger(id) || id < 1) return null;
  const avatar = text(item.avatar).trim();
  return {
    id,
    key: text(item.key),
    name: text(item.name).trim() || "Axtar.az",
    icon: text(item.icon).trim(),
    color: safeColor(item.bg_color),
    avatar: /^https?:\/\//i.test(avatar) ? safeImage(avatar) : null,
  };
}

/** One row of GET my/notifications/senders: {sender, last: {title, body, created_at}, unread} */
export function mapSenderSummary(value: unknown): SenderSummary | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Record<string, unknown>;
  const sender = mapSender(item.sender);
  if (!sender) return null;
  const last = item.last && typeof item.last === "object" ? item.last as Record<string, unknown> : {};
  return { sender, title: text(last.title), body: text(last.body), when: last.created_at ?? null, unread: count(item.unread) };
}

/** Only links inside this site are followed: data.url = "/ad/..." (old "/product/..." links are redirected) */
function internalHref(data: unknown) {
  const ticketId = validTicketId(data && typeof data === "object" && "ticket_id" in data ? data.ticket_id : null);
  if (ticketId) return ticketLink(ticketId);
  const url = data && typeof data === "object" && "url" in data ? data.url : null;
  if (typeof url !== "string" || !url.startsWith("/") || /[\\\u0000-\u001f\u007f]/.test(url) || url.startsWith("//")) return null;
  // Dot segments can turn a site-relative path into a protocol-relative link.
  const path = new URL(url, "https://axtar.az");
  return path.pathname.startsWith("//") ? null : url;
}

/** One notification of GET my/notifications/senders/{sender} and of the `system-notification` websocket event */
export function mapNotification(value: unknown): SystemNotification | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Record<string, unknown>;
  const id = Number(item.id);
  if (!Number.isSafeInteger(id) || id < 1) return null;
  return {
    id,
    title: text(item.title),
    body: text(item.body),
    when: item.created_at ?? null,
    seen: toMillis(item.seen_at) !== null || item.seen === true || item.seen === 1 || item.seen === "1",
    href: internalHref(item.data),
  };
}

/** Rows of a plain array or of a Laravel paginator ({data: [...], meta: {last_page}}) */
export function listOf(data: unknown): { rows: unknown[]; lastPage: number } {
  if (Array.isArray(data)) return { rows: data, lastPage: 1 };
  if (data && typeof data === "object") {
    const page = data as { data?: unknown; meta?: { last_page?: unknown }; last_page?: unknown };
    if (Array.isArray(page.data)) {
      const lastPage = Number(page.meta?.last_page ?? page.last_page);
      return { rows: page.data, lastPage: Number.isSafeInteger(lastPage) && lastPage > 0 ? lastPage : 1 };
    }
  }
  return { rows: [], lastPage: 1 };
}

export function refreshNotificationUnread() {
  window.dispatchEvent(new Event("notifications-updated"));
}

/** History can race a socket delivery or an explicit read acknowledgement. */
export function mergeNotifications(current: SystemNotification[], incoming: SystemNotification[]) {
  const byId = new Map(current.map(row => [row.id, row]));
  for (const row of incoming) {
    const previous = byId.get(row.id);
    byId.set(row.id, previous?.seen && !row.seen ? { ...row, seen: true } : row);
  }
  return [...byId.values()].sort((a, b) => a.id - b.id);
}
