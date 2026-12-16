type Page<T> = { items: T[]; total: number; lastPage?: number };

// Limit simultaneous requests, never the number of matching listings.
// Commit pages in source order and reject partial or inconsistent snapshots.
export async function completeInventory<T extends { id: number | string }>(
  read: (page: number) => Promise<Page<T>>, size: number, signal?: AbortSignal,
): Promise<T[] | null> {
  signal?.throwIfAborted();
  const first = await read(1);
  const { total } = first;
  if (!Number.isSafeInteger(total) || total < 0) return null;
  const last = first.lastPage && first.lastPage > 1 ? first.lastPage : Math.max(1, Math.ceil(total / size));
  if (!Number.isSafeInteger(last) || last > Math.max(1, total)) return null;
  const rows = new Map<T["id"], T>();
  function append(page: Page<T>) {
    if (page.total !== total || page.lastPage !== first.lastPage || (total && !page.items.length)) return false;
    for (const item of page.items) {
      if (item.id == null || rows.has(item.id)) return false;
      rows.set(item.id, item);
    }
    return rows.size <= total;
  }
  if (!append(first)) return null;
  const concurrency = 4;
  for (let start = 2; start <= last; start += concurrency) {
    signal?.throwIfAborted();
    const length = Math.min(concurrency, last - start + 1);
    const pages = await Promise.all(Array.from({ length }, (_, i) => read(start + i)));
    if (!pages.every(append)) return null;
  }
  signal?.throwIfAborted();
  return rows.size === total ? Array.from(rows.values()) : null;
}
