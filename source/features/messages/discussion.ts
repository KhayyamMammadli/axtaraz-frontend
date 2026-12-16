import type { Conversation, Message } from "./api";
import { toMillis } from "@/features/realtime/penalty";

export function verifiedRecipient(
  productId: number | null, business: string | undefined,
  detail?: { listing: { id: string; seller?: { id: number; href: string } }; active: boolean } | null,
) {
  if (!detail?.active || Number(detail.listing.id) !== productId) return false;
  const seller = detail.listing.seller;
  return business === undefined || (typeof business === "string" && /^[1-9]\d*$/.test(business) &&
    Number(business) === seller?.id && seller.href === "/ownerships/" + business);
}

export function listingContext(product: Record<string, unknown>) {
  const old = product.price_before ?? product.previous_price;
  const time = product.price_changed_at;
  const status = typeof product.status === "string" ? product.status.trim().toLowerCase() : "";
  const deleted = product.trashed === true || product.trashed === 1 || product.trashed === "1" ||
    status === "deleted" || status === "trashed";
  const inactive = deleted || product.active === false || product.active === 0 || product.active === "0" ||
    ["inactive", "expired", "blocked", "sold", "archived", "closed"].includes(status);
  const changed = priceLabel(old) && priceLabel(product.price) && Number(old) !== Number(product.price);
  return {
    trashed: deleted, inactive,
    previousPrice: changed ? priceLabel(old) : undefined,
    priceChangedAt: changed && toMillis(time) !== null ? String(time) : undefined,
  };
}

export function compareActivity(a: Conversation, b: Conversation, oldest: boolean) {
  if ((a.activityAt == null) !== (b.activityAt == null)) return a.activityAt == null ? 1 : -1;
  const byTime = (a.activityAt ?? 0) - (b.activityAt ?? 0);
  const order = byTime || (a.lastMessageId ?? 0) - (b.lastMessageId ?? 0) || a.id - b.id;
  return oldest ? order : -order;
}

export function unreadTarget(source: Record<string, unknown> | undefined, lastPage: number) {
  const number = (value: unknown) => typeof value === "number" || typeof value === "string" && /^[1-9]\d*$/.test(value) ? Number(value) : NaN;
  const id = number(source?.first_unread_id ?? source?.first_unread_message_id);
  const page = number(source?.first_unread_page ?? source?.first_unread_message_page);
  if (!Number.isSafeInteger(id) || id < 1 || !Number.isSafeInteger(page) || page < 1 || page > lastPage) return;
  return { id, page };
}

export function mergeHistory(...chunks: Message[][]) {
  const messages = new Map<number, Message>();
  for (const chunk of chunks) for (const message of chunk) {
    const old = messages.get(message.id);
    // A late response may omit receipts. Never reinstate deleted content or regress confirmed reads.
    if (old?.deleted && !message.deleted) continue;
    if (old?.receipt === "read") {
      messages.set(message.id, { ...message, receipt: "read", unread: false, readAt: message.readAt ?? old.readAt });
    } else if (old?.receipt === "delivered" && message.receipt === "sent") {
      messages.set(message.id, { ...message, receipt: "delivered" });
    } else messages.set(message.id, message);
  }
  return [...messages.values()].sort((a,b) => a.id - b.id);
}

/** A cached thread for the same product can belong to a different business. */
export function matchesRecipient(row: Conversation, customer: number, product: number, business?: number) {
  return !row.inactive && row.productId === product && row.ownershipId === business &&
    (business !== undefined || row.type !== "business") &&
    (row.creatorId === undefined ? row.isMine : row.creatorId === customer);
}

export function blockState(detail: Record<string, unknown>) {
  const yes = (value: unknown) => value === true || value === 1 || value === "1";
  const blockedByMe = yes(detail.blocked_by_me);
  return { blockedByMe, blocked: blockedByMe || yes(detail.blocked_by_opponent) };
}

/** Keep missing price history on partial updates, but never show it against a different price. */
export function listingUpdate(previous: Conversation, product: Record<string, unknown>) {
  const context = listingContext(product);
  const price = product.price === undefined ? previous.listingPrice : priceLabel(product.price);
  const preserveHistory = price === previous.listingPrice && product.price_before === undefined &&
    product.previous_price === undefined;
  const preserveStatus = product.status == null && product.trashed == null && product.active == null;
  return {
    listingPrice: price,
    previousPrice: preserveHistory ? previous.previousPrice : context.previousPrice,
    priceChangedAt: preserveHistory ? previous.priceChangedAt : context.priceChangedAt,
    inactive: preserveStatus ? previous.inactive : context.inactive,
    trashed: preserveStatus ? previous.trashed : context.trashed,
  };
}

export function priceLabel(value: unknown) {
  return (typeof value === "number" || typeof value === "string" && value.trim()) &&
    Number.isFinite(Number(value)) && Number(value) >= 0 ? String(value).trim() + " ₼" : "";
}

export function changedRecipient(previous: Conversation, product: Record<string, unknown>) {
  const id = product.product_id ?? product.id;
  return (previous.productId != null && id != null && Number(id) !== previous.productId) ||
    (previous.ownershipId != null && product.ownership_id !== undefined && Number(product.ownership_id) !== previous.ownershipId);
}

export function socketReceipt(threadId: number, event: Record<string, unknown>, messages: Message[]) {
  if (Number(event.meta_id) !== threadId || (event.action !== "read" && event.action !== "seen")) return messages;
  const messageId = Number(event.message_id);
  if (!Number.isSafeInteger(messageId) || messageId < 1) return messages;
  const readAt = [event.read_at, event.seen_at].find((value): value is string =>
    typeof value === "string" && toMillis(value) !== null);
  // Events without a confirmed time only trigger the normal history refresh.
  if (!readAt) return messages;
  return messages.map(message => message.id === messageId && message.mine && !message.deleted
    ? { ...message, receipt: "read" as const, readAt: message.readAt ?? readAt } : message);
}
