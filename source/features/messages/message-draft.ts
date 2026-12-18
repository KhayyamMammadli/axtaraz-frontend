import { businessFields, mapConversation, safeImage, type Conversation } from "./api";
import type { MessageAttachment } from "./media";

export type Recipient = { title: string; price: string; image: string; slug: string; name?: string; avatar?: string; business: boolean; ownerId?: number };

export function draftConversation(draftProductId: number | null, recipient?: Recipient): Conversation | null {
  if (!draftProductId) return null;
  return {
    ...mapConversation({ id: -draftProductId }),
    productId: draftProductId,
    ownershipId: recipient?.ownerId,
    title: recipient?.title || "Elan",
    person: recipient?.name || "Elan sahibi",
    image: safeImage(recipient?.avatar),
    listingTitle: recipient?.title || "Elan",
    listingPrice: recipient?.price || "",
    listingImage: safeImage(recipient?.image),
    listingHref: recipient ? `/ad/${encodeURIComponent(recipient.slug)}` : "/full-search",
    type: recipient?.business ? "business" : "ad",
    preview: "Yeni söhbət",
  };
}

/** New discussion with a business ("Mesaj yaz" of its page): {id, title, image} of GET my/messages/business/{id} */
export function businessDraft(business: Record<string, unknown> | null): Conversation | null {
  if (!business) return null;
  const card = businessFields(business);
  return { ...mapConversation({ id: -(card.businessId ?? 1) }), ...card, person: card.title, type: "business", preview: "Yeni söhbət" };
}

export function messageRequest(key: "product_id" | "business_id" | "meta_id", recipient: number, text: string, attachment?: MessageAttachment): RequestInit {
  if (attachment) {
    const body = new FormData();
    body.set(key, String(recipient));
    // Several images of one message go as images[] (10 MB each); a single image stays `image` (15 MB)
    if (attachment.kind === "image" && attachment.files && attachment.files.length > 1) {
      for (const file of attachment.files) body.append("images[]", file);
    } else body.set(attachment.kind, attachment.file);
    if (text) body.set("text", text);
    return { method: "POST", body };
  } else {
    return { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ [key]: recipient, text }) };
  }
}
