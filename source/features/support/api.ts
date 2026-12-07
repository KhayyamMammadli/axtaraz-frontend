import { AXTAR_API_BASE_URL } from "@/features/axtar-api";
import { proxyRequest } from "@/features/messages/api";
import { isMessageContentFile } from "@/features/messages/media";
import { listOf } from "@/features/notifications/api";

export type SupportStatus = "open" | "answered" | "closed";
export type SupportTicket = { id: number; subject: string; status: SupportStatus; when: unknown; unread: number; preview: string };
export type SupportMessage = { id: number; mine: boolean; author: string; text: string; when: unknown; images: string[] };

export const supportStatusLabels: Record<SupportStatus, string> = { open: "Açıq", answered: "Cavablandı", closed: "Bağlı" };
export const maxSupportSubject = 200;
export const maxSupportText = 10000;

export function supportApi(path: string, init?: RequestInit) {
  return proxyRequest("/api/my/support", path, init, "Dəstək sorğusu alınmadı.");
}

const text = (value: unknown) => typeof value === "string" ? value : "";

export function supportStatus(value: unknown): SupportStatus {
  return value === "answered" || value === "closed" ? value : "open";
}

export function mapTicket(value: unknown): SupportTicket | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Record<string, unknown>;
  const id = Number(item.id);
  if (!Number.isSafeInteger(id) || id < 1) return null;
  const unread = Number(item.unread_customer ?? item.unread);
  const last = item.last_message && typeof item.last_message === "object" ? item.last_message as Record<string, unknown> : null;
  return {
    id,
    subject: text(item.subject).trim() || `Müraciət #${id}`,
    status: supportStatus(item.status),
    when: item.last_message_at ?? item.updated_at ?? item.created_at ?? null,
    unread: Number.isFinite(unread) && unread > 0 ? Math.floor(unread) : 0,
    preview: last ? text(last.text) : text(item.last_message),
  };
}

/**
 * Image of a support message. A private file ("…/support-content/{ticket}/{file}" or a bare file name) is read
 * through this site's /api/support-content proxy with the customer's token; a public http(s) link is used as it is.
 */
function attachmentSource(value: unknown, ticketId: number): string | null {
  const item = value && typeof value === "object" ? value as Record<string, unknown> : null;
  const link = typeof value === "string" ? value : text(item?.url) || text(item?.path) || text(item?.file);
  if (!link) return null;
  if (isMessageContentFile(link)) return `/api/support-content/${ticketId}/${encodeURIComponent(link)}`;
  try {
    const url = new URL(link, AXTAR_API_BASE_URL);
    const match = url.pathname.match(/\/support-content\/([1-9]\d*)\/([^/]+)$/);
    if (match) {
      const file = decodeURIComponent(match[2]);
      return isMessageContentFile(file) ? `/api/support-content/${match[1]}/${encodeURIComponent(file)}` : null;
    }
    if (!/^https?:\/\//i.test(link) || !["http:", "https:"].includes(url.protocol)) return null;
    return url.href;
  } catch {
    return null;
  }
}

/** A row of support_messages, also the `message` of the `support-message` websocket event */
export function mapSupportMessage(value: unknown, ticketId: number): SupportMessage | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Record<string, unknown>;
  const id = Number(item.id);
  if (!Number.isSafeInteger(id) || id < 1) return null;
  const attachments = Array.isArray(item.attachments) ? item.attachments : [];
  return {
    id,
    mine: item.author_type === "customer",
    author: text(item.author_name).trim(),
    text: text(item.text),
    when: item.created_at ?? null,
    images: attachments.map(attachment => attachmentSource(attachment, ticketId)).filter((source): source is string => source !== null),
  };
}

/** GET my/support/tickets/{ticket}: {ticket: {...}, messages: [...]} (messages may also be nested in the ticket) */
export function mapTicketDetail(data: unknown, ticketId: number) {
  const root = data && typeof data === "object" ? data as Record<string, unknown> : {};
  const source = root.ticket && typeof root.ticket === "object" ? root.ticket as Record<string, unknown> : root;
  const messages = listOf(root.messages ?? source.messages).rows
    .map(item => mapSupportMessage(item, ticketId))
    .filter((item): item is SupportMessage => item !== null)
    .sort((a, b) => a.id - b.id);
  return { ticket: mapTicket(source), messages };
}

function body(fields: Record<string, string>, image?: File): RequestInit {
  if (!image) return { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(fields) };
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) if (value) form.set(key, value);
  form.set("image", image);
  return { method: "POST", body: form };
}

/** Creates a ticket with its first message and returns the ticket id */
export async function createTicket(subject: string, message: string, image?: File) {
  const payload = await supportApi("/tickets", body({ subject, text: message }, image));
  const id = Number(payload.data?.ticket?.id ?? payload.data?.id ?? payload.data?.ticket_id);
  if (!Number.isSafeInteger(id) || id < 1) throw new Error("Müraciət yaradıldı, amma cavab düzgün deyil.");
  refreshSupportUnread();
  return id;
}

export function sendTicketMessage(ticketId: number, message: string, image?: File) {
  return supportApi(`/tickets/${ticketId}/messages`, body({ text: message }, image));
}

export function closeTicket(ticketId: number) {
  return supportApi(`/tickets/${ticketId}/close`, { method: "POST" });
}

export function refreshSupportUnread() {
  window.dispatchEvent(new Event("support-updated"));
}
