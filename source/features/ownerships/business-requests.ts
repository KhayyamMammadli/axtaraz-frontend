import type { Conversation } from "../messages/api";
import { businessPhoneNumber } from "./business-contact";
import { bakuTimestamp } from "./business-time";
import { workspacePlan } from "./owner-workspace";
import type { Ownership } from "./api";

export const labels = { price: "Qiymət sorğusu", call: "Geri zəng", message: "Mesaj" };
export type Kind = keyof typeof labels;
export type RequestKind = Exclude<Kind, "message">;
export type Entry = {
  id: number; version: number; kind: Kind; person: string; text: string;
  clientId?: number; source?: string; phone?: string; date?: number; answered: boolean; reply?: string;
};
export type RequestFields = {
  kind: RequestKind; subject: string; note: string; phone: string; date: string; time: string; consent: boolean;
};

export function requestAccess(business: Pick<Ownership, "package" | "level" | "status" | "id">,
  simulation: boolean, ids?: ReadonlySet<number>, now = Date.now()) {
  const plan = business.package;
  if (!simulation && (business.status !== "active" || !Number.isSafeInteger(business.id) || business.id <= 0 ||
    (plan && (plan.status !== "active" || (plan.ends_at && !(Date.parse(plan.ends_at) > now)))))) return false;
  const { has } = workspacePlan(plan?.title || business.level || "", simulation ? ids : undefined);
  return [32, 33, 34].every(has);
}

const phoneLabel = "Əlaqə nömrəsi";
export function prepareRequest(fields: RequestFields, now = Date.now()) {
  const subject = fields.subject.trim().replace(/\s+/g, " ");
  const note = fields.note.trim();
  if (subject.length > 200 || note.length > 700) return { error: "Mətni bir qədər qısaldın." };
  if (fields.kind === "price") {
    if (!subject) return { error: "Hansı məhsul və ya xidmətin qiymətini soruşursunuz?" };
    return { text: [labels.price, subject, note].filter(Boolean).join("\n") };
  }
  const digits = businessPhoneNumber(fields.phone);
  if (!digits) return { error: "Telefon nömrəsini tam yazın." };
  if (!(bakuTimestamp(fields.date + "T" + fields.time) > now)) {
    return { error: "Zəng üçün qarşıdakı gün və saatı seçin." };
  }
  if (!fields.consent) return { error: "Zəng üçün nömrənizi paylaşmağa razılıq verin." };
  const when = fields.date.split("-").reverse().join(".") + " · " + fields.time + " (Bakı vaxtı)";
  const phone = "+" + digits;
  return { phone, text: [labels.call, when, phoneLabel + " " + phone, note].filter(Boolean).join("\n") };
}

// The current inbox supplies the latest message of each conversation, not a ticket history.
export function businessEntry(row: Conversation, businessId: number): Entry | undefined {
  if (!Number.isSafeInteger(businessId) || businessId <= 0 || !Number.isSafeInteger(row.id) || row.id <= 0 || row.trashed ||
    (row.businessId ?? row.ownershipId) !== businessId ||
    (row.ownershipId !== undefined && row.ownershipId !== businessId)) return;
  const [prefix, ...rest] = row.preview.split("\n");
  const kind = prefix === labels.price ? "price" : prefix === labels.call ? "call" : "message";
  const phone = kind === "call" && rest[1]?.match(/^Əlaqə nömrəsi (\+994[1-9]\d{8})$/)?.[1];
  return {
    id: row.id, version: row.lastMessageId ?? row.activityAt ?? 0, kind,
    clientId: row.creatorId && Number.isSafeInteger(row.creatorId) && row.creatorId > 0 ? row.creatorId : undefined,
    person: row.person.trim() || "Müştəri", text: kind === "message" ? row.preview : rest.join("\n"),
    date: row.activityAt, phone: phone || undefined, answered: row.lastMessageMine === true,
  };
}

export type Closed = Record<number, number>;
export function stateOf(entry: Entry, closed: Closed) {
  return closed[entry.id] === entry.version ? "closed" : entry.answered ? "answered" : "open";
}

export function toggleClosed(entry: Entry, closed: Closed): Closed {
  const next = { ...closed };
  if (stateOf(entry, closed) === "closed") delete next[entry.id];
  else next[entry.id] = entry.version;
  return next;
}
