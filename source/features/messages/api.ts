import { accountSignal } from "@/features/auth/account-scope";
import { listingContext, priceLabel } from "./discussion";
import { toMillis } from "@/features/realtime/penalty";
import { AXTAR_API_BASE_URL } from "@/features/axtar-api";
import { isMessageContentFile, type MessageMediaKind } from "./media";
import { clearRestriction, reportPenalty, reportRestriction } from "@/features/realtime/penalty";

/** `extra`: the other pictures when one message carries several images */
type MessageContent = { kind: MessageMediaKind; src: string; duration?: number; extra?: string[] };
type MessageReceipt = "sent" | "delivered" | "read";
export type Message = { id: number; text: string; time: string; mine: boolean; timestamp?: string; unread?: boolean; readAt?: string; receipt: MessageReceipt; content?: MessageContent; deleted?: boolean };
export type Conversation = { id:number;productId?:number;businessId?:number;ownershipId?:number;activityAt?:number;inactive?:boolean;priceChangedAt?:string;creatorId?:number;title:string;image:string;listingTitle:string;listingPrice:string;listingImage:string;listingHref:string;preview:string;date:string;lastMessageId?:number;lastMessageMine?:boolean;previousPrice?:string;recentIncoming?:boolean;person:string;type:"ad"|"business";isMine:boolean;interested:boolean;unread:boolean;favorite:boolean;messages:Message[];blocked?:boolean;blockedByMe?:boolean;canDelete?:boolean;lastSeen?:string;trashed?:boolean };
export const defaultAvatar="https://api.axtar.az/img/user/default.png";
export function safeImage(value:unknown) { if(typeof value!=="string")return defaultAvatar;try{const url=new URL(value);if(!["http:","https:"].includes(url.protocol))return defaultAvatar;if(url.hostname==="api.axtar.az")url.protocol="https:";return url.href;}catch{return defaultAvatar;} }

function errorMessages(value: unknown): string[] {
  if (typeof value === "string") return value.trim() ? [value.trim()] : [];
  if (Array.isArray(value)) return value.flatMap(errorMessages);
  if (value && typeof value === "object") return Object.values(value).flatMap(errorMessages);
  return [];
}

/** A failed request of the customer's message / notification / support proxies */
export class MessageApiError extends Error {
  readonly status: number;
  readonly payload: unknown;
  constructor(message: string, status: number, payload: unknown) {
    super(message);
    this.name = "MessageApiError";
    this.status = status;
    this.payload = payload;
  }
}

/**
 * Shared fetch of the /api/my/* message proxies. A 429 with `penalty` starts the flood countdown and a 403 with
 * `restricted` blocks the composers (features/realtime/penalty); both still throw so the caller shows the message.
 */
export async function proxyRequest(base: string, path: string, init?: RequestInit, fallback = "Mesaj sorğusu alınmadı.") {
  const account = accountSignal();
  const signal = init?.signal && typeof AbortSignal.any === "function" ? AbortSignal.any([account, init.signal]) : init?.signal ?? account;
  const response = await fetch(`${base}${path}`, { ...init, signal, cache: "no-store" });
  account.throwIfAborted();
  signal.throwIfAborted();
  if (response.status === 204) return { success: true };
  const payload=await response.json().catch(() => null);
  account.throwIfAborted();
  signal.throwIfAborted();
  if (!response.ok || !payload || payload.success === false) {
    const penalty = payload?.penalty ?? payload?.data?.penalty;
    const restricted = payload?.restricted ?? payload?.data?.restricted;
    if (response.status === 429) reportPenalty(penalty);
    if (response.status === 403) reportRestriction(restricted);
    const details = [...new Set(errorMessages(payload?.errors))].join("\n");
    const reason = response.status === 403 && typeof restricted?.reason === "string" ? restricted.reason.trim() : "";
    throw new MessageApiError(details || payload?.message || reason || (
      response.status === 413 ? "Faylın ölçüsü icazə verilən həddi keçir."
        : response.status === 429 ? "Çox sürətli göndərirsiniz. Bir az sonra yenidən cəhd edin."
        : response.status === 403 ? "Mesaj göndərmək məhdudlaşdırılıb."
        : fallback), response.status, payload);
  }
  return payload;
}

export async function messagesApi(path:string, init?:RequestInit) {
  const payload = await proxyRequest("/api/my/messages", path, init);
  // A message that went through proves the moderator block is over
  if (path === "" && init?.method === "POST") clearRestriction();
  return payload;
}

function contentSource(value: unknown): string | undefined {
  const link = typeof value === "string" ? value
    : value && typeof value === "object" && "url" in value && typeof value.url === "string" ? value.url : "";
  if (!link) return;
  try {
    // The api builds the link from its own APP_URL (localhost:7073, api.axtar.az ...), so only the path is used:
    // the file is always read through this site's /api/message-content proxy with the customer's token.
    const url = new URL(link, AXTAR_API_BASE_URL);
    const match = url.pathname.match(/\/message-content\/([1-9]\d*)\/([^/]+)$/);
    if (!match) return;
    const file = decodeURIComponent(match[2]);
    if (!isMessageContentFile(file)) return;
    return `/api/message-content/${match[1]}/${encodeURIComponent(file)}`;
  } catch {
    return;
  }
}

function mapMessageContent(kind: unknown, value: unknown): MessageContent | undefined {
  if ((kind !== "voice" && kind !== "image") || !value || typeof value !== "object") return;
  const item = value as Record<string, unknown>;
  // Several images of one message: content.images = [{url} | "url", ...] (content.url, when sent, is the first one)
  const list: unknown[] = kind === "image" ? (Array.isArray(item.images) ? item.images : Array.isArray(item.urls) ? item.urls : []) : [];
  const sources = [...new Set([contentSource(item), ...list.map(contentSource)]
    .filter((source): source is string => Boolean(source)))];
  if (!sources.length) return;
  const duration = typeof item.duration === "number" ? item.duration : undefined;
  return { kind, src: sources[0], duration, ...(sources.length > 1 ? { extra: sources.slice(1) } : {}) };
}

export const deletedMessageText = "Mesaj moderator tərəfindən silinib";
const isDeleted = (item?: Record<string, unknown>) => item?.deleted === true || item?.deleted === 1;

function messageText(item?: Record<string, unknown>) {
  if (typeof item?.message === "string") return item.message;
  return typeof item?.text === "string" ? item.text : "";
}

export function messagePreview(item?: Record<string, unknown>) {
  if (isDeleted(item)) return deletedMessageText;
  return messageText(item) || (item?.type === "voice" ? "Səsli mesaj" : item?.type === "image" ? "Şəkil" : "");
}

function receiptDate(value: unknown): value is string {
  return typeof value === "string" && toMillis(value) !== null && !/^0+$/.test(value.trim());
}

function messageReceipt(item: Record<string, unknown>): MessageReceipt {
  const confirmed = (value: unknown) => value === true || value === 1 || value === "1";
  const status = typeof item.status === "string" ? item.status.toLowerCase() : "";
  if (status === "read" || status === "seen" ||
      [item.read, item.is_read, item.seen, item.is_seen].some(confirmed) ||
      [item.read_at, item.seen_at].some(receiptDate)) return "read";
  if (status === "delivered" || [item.delivered, item.is_delivered].some(confirmed) ||
      receiptDate(item.delivered_at)) return "delivered";
  return "sent";
}

export function mapMessage(item: Record<string, unknown>): Message {
  // Removed by a moderator: only the placeholder is shown
  const deleted = isDeleted(item);
  const receipt = messageReceipt(item);
  const readAt = [item.read_at, item.seen_at].find(receiptDate);
  return {
    id: Number(item.id),
    text: deleted ? "" : messageText(item),
    time: String(item.created_at ?? ""),
    mine: item.owner === true || item.owner === 1 || item.owner === "1",
    receipt,
    unread: (item.owner === false || item.owner === 0 || item.owner === "0") && [item.read, item.seen, item.is_read, item.is_seen].some(value => value === false || value === 0 || value === "0") && receipt !== "read",
    readAt: typeof readAt === "string" ? readAt : undefined,
    timestamp: typeof item.created_at_full === "string" ? item.created_at_full : undefined,
    content: deleted ? undefined : mapMessageContent(item.type, item.content),
    deleted,
  };
}

export function latestReplyId(messages: readonly Message[]) {
  return messages.reduce((latest, message) =>
    !message.mine && Number.isSafeInteger(message.id) ? Math.max(latest, message.id) : latest, 0);
}

export function visibleMessageReceipt(message: Message, replyId: number): MessageReceipt {
  return message.mine && message.receipt === "sent" && message.id > 0 && message.id < replyId
    ? "delivered"
    : message.receipt;
}
export function mapConversation(item:Record<string,any>):Conversation {
  const product=item.product_params||{};
  let image=defaultAvatar;
  try {const images=typeof product.images==="string"?JSON.parse(product.images):product.images;if(images?.[0])image=safeImage(String(images[0]).startsWith("http")?images[0]:`https://storage.axtar.az/uploads/products/min/${images[0]}`);}catch{}
  const owner=item.owner===true || item.owner===1 || item.owner==="1";
  const slug = product.id_slug || (product.slug && product.product_id ? `${product.slug}-${product.product_id}` : "");
  // Written from a business page (messages_meta.type = business): the business stands in for the ad
  if (item.type==="business"&&item.business) return {...mapConversation({...item,type:"product",business:null}),...businessFields(item.business),type:"business"};
  return {
    ...listingContext(product),
    activityAt: toMillis(item.message?.created_at_full) ?? toMillis(item.message?.created_at) ?? toMillis(item.created_at) ?? undefined,
    ownershipId: Number(product.ownership_id ?? item.ownership_id) || undefined,
    id:Number(item.id),productId:Number(product.product_id ?? product.id) || undefined,creatorId:Number(item.created_by_id) || undefined,title:product.title||"Söhbət",image,listingTitle:product.title||"",listingPrice:priceLabel(product.price),listingImage:image,listingHref:slug?`/ad/${encodeURIComponent(slug)}`:"/full-search",preview:messagePreview(item.message),date:item.message?.created_at||item.created_at||"",lastMessageId:Number(item.message?.id)||undefined,lastMessageMine:typeof item.message?.owner==="boolean"?item.message.owner:undefined,person:[item.first_name,item.last_name].filter(Boolean).join(" "),type:item.type==="business"||product.ownership_id||item.ownership_id?"business":"ad",isMine:owner,interested:!owner,unread:Number(item.not_seen)>0,favorite:item.starred===true||item.starred===1||item.starred==="1",messages:[],canDelete:owner};
}
/** The card fields of a discussion with a business ({id, title, image, trashed, active} of the api) */
export function businessFields(business:Record<string,any>):Pick<Conversation,"businessId"|"productId"|"title"|"image"|"listingTitle"|"listingPrice"|"listingImage"|"listingHref"|"trashed"> {
  const id=Number(business.id)||undefined;
  const image=business.image?safeImage(business.image):defaultAvatar;
  const title=typeof business.title==="string"&&business.title?business.title:"Sahibkarlıq";
  return {businessId:id,productId:undefined,title,image,listingTitle:title,listingPrice:"",listingImage:image,listingHref:id?`/ownerships/${id}`:"/ownerships",trashed:business.trashed===true};
}
export function refreshUnread(){window.dispatchEvent(new Event("messages-updated"));}
