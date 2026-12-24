import { accountSignal } from "../auth/account-scope";
import { mapConversation, mapMessage, messagesApi, refreshUnread } from "../messages/api";
import { messageRequest } from "../messages/message-draft";
import { loadFilteredPages, readPage } from "../messages/paged-results";
import { businessEntry, labels } from "./business-requests";

export async function submitBusinessRequest(id: number, text: string, signal: AbortSignal) {
  if (!Number.isSafeInteger(id) || id <= 0) throw new Error("Biznes tapılmadı.");
  const account = accountSignal();
  const { data } = await messagesApi("/business/" + id, { signal });
  const thread = Number(data?.meta_id);
  const existing = Number.isSafeInteger(thread) && thread > 0;
  if (!data || data.own || data.blocked || data.inactive || data.business?.trashed || data.business?.active === false ||
    (data.business && Number(data.business.id) !== id) || (!existing && !data.business)) {
    throw new Error("Bu biznesə mesaj göndərmək mümkün deyil.");
  }
  account.throwIfAborted();
  signal.throwIfAborted();
  const request = existing ? messageRequest("meta_id", thread, text) : messageRequest("business_id", id, text);
  await messagesApi("", { ...request, signal });
  if (typeof window !== "undefined") refreshUnread();
}

export async function businessInbox(id: number, page: number, signal: AbortSignal) {
  const result = await loadFilteredPages(async number => {
    const payload = await messagesApi("/discussions?page=" + number, { signal });
    return readPage(Array.isArray(payload.data) ? payload : payload.data, mapConversation);
  }, page, true, signal);
  return {
    entries: result.rows.flatMap(row => businessEntry(row, id) ?? []),
    range: result.range, pages: result.lastPage,
  };
}

// Reading a thread may mark it seen. Only do this after the owner opts in.
export async function requestHistory(businessId: number, thread: number, page: number, signal: AbortSignal) {
  if (![businessId, thread, page].every(id => Number.isSafeInteger(id) && id > 0)) throw new Error();
  const scoped = AbortSignal.any([signal, accountSignal()]);
  const path = "/discussions/" + thread;
  const head = await messagesApi(path, { signal: scoped });
  const row = mapConversation(head.data);
  if (row.id !== thread || !businessEntry(row, businessId)) throw new Error();
  const { data } = await messagesApi(path + "/messages?page=" + page, { signal: scoped });
  scoped.throwIfAborted();
  if (!Array.isArray(data?.data) || Number(data.meta?.current_page ?? data.current_page ?? page) !== page) throw new Error();
  const found = new Map<number, {id: number; title: string; text: string; time: string}>();
  for (const raw of data.data) {
    if (!raw || ![false, 0, "0"].includes(raw.owner) || Number(raw.meta_id ?? thread) !== thread) continue;
    const message = mapMessage(raw);
    const [title, ...body] = message.text.split("\n");
    if (message.deleted || !Number.isSafeInteger(message.id) || message.id <= 0 ||
      (title !== labels.price && title !== labels.call) || !body.join("").trim()) continue;
    found.set(message.id, { id: message.id, title, text: body.join("\n"), time: message.time });
  }
  return { items: [...found.values()], more: Number(data.meta?.last_page ?? data.last_page) > page };
}
