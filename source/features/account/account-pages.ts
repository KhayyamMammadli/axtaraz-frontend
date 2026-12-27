import { accountJson, accountSignal } from "@/features/auth/account-scope";

/** Read customer pages only when a local filter needs them. Keep the ordinary view paged. */
export async function accountPages<T extends { id: string | number }>(url: string, signal: AbortSignal,
  rowKey: (item: T) => string = item => String(item.id)) {
  const account = accountSignal();
  const rows = new Map<string, T>();
  async function read(page: number) {
    const { response, payload } = await accountJson(url + (url.includes("?") ? "&" : "?") + "page=" + page, { signal }, account);
    const data = payload?.data;
    if (!response.ok || !Array.isArray(data?.items) || !Number.isSafeInteger(data.meta?.last_page)) {
      throw new Error(payload?.message || "Siyahı tam yüklənmədi.");
    }
    return data as { items: T[]; meta: { last_page: number } };
  }
  const first = await read(1);
  const add = (items: T[]) => items.forEach(item => rows.set(rowKey(item), item));
  add(first.items);
  for (let page = 2; page <= first.meta.last_page; page += 3) {
    signal.throwIfAborted();
    const batch = await Promise.all(Array.from({ length: Math.min(3, first.meta.last_page - page + 1) }, (_, i) => read(page + i)));
    for (const result of batch) add(result.items);
  }
  return [...rows.values()];
}
