/** The current proxies only forward 'page' (plus q/type for conversations).
 * Work with complete small result sets on demand, never crawl an unbounded inbox. */
export const maxLocalPages = 8;

export type ResultPage<T> = { rows: T[]; lastPage: number; total?: number; perPage?: number };

export function readPage<T>(input: unknown, map: (row: Record<string, unknown>) => T | null): ResultPage<T> {
  const page = input as { data?: unknown; meta?: Record<string, unknown>; last_page?: unknown; total?: unknown; per_page?: unknown };
  const data = Array.isArray(input) ? input : page?.data;
  if (!Array.isArray(data)) throw new Error("Siyahı düzgün yüklənmədi.");
  const positive = (value: unknown) => Number.isSafeInteger(Number(value)) && Number(value) > 0 ? Number(value) : undefined;
  const total = page?.meta?.total ?? page?.total;
  return {
    rows: data.flatMap(row => {
      const item = row && typeof row === "object" ? map(row) : null;
      return item === null ? [] : [item];
    }),
    lastPage: positive(page?.meta?.last_page ?? page?.last_page) ?? 1,
    perPage: positive(page?.meta?.per_page ?? page?.per_page),
    total: total === 0 || total === "0" ? 0 : positive(total),
  };
}

export async function loadPages<T extends { id: number }>(
  load: (page: number) => Promise<ResultPage<T>>, page: number, collect: boolean, signal: AbortSignal,
) {
  signal.throwIfAborted();
  const loaded = await load(page);
  const unique = (rows: T[]) => [...new Map(rows.filter(row => Number.isSafeInteger(row.id) && row.id > 0)
    .map(row => [row.id, row])).values()];
  const current = { ...loaded, rows: unique(loaded.rows) };
  signal.throwIfAborted();
  const canCollect = collect && current.lastPage > 1 && current.lastPage <= maxLocalPages;
  if (!canCollect) return { ...current, complete: current.lastPage === 1 && (current.total === undefined || current.total === current.rows.length) };
  const pages = [current];
  const pending = Array.from({ length: current.lastPage }, (_, i) => i + 1).filter(n => n !== page);
  while (pending.length) {
    signal.throwIfAborted();
    const batch = await Promise.all(pending.splice(0, 2).map(load));
    signal.throwIfAborted();
    if (batch.some(result => result.lastPage !== current.lastPage ||
        (current.total !== undefined && result.total !== undefined && result.total !== current.total))) return { ...current, complete: false };
    pages.push(...batch);
  }
  const rows = unique(pages.flatMap(part => part.rows));
  if (pages.some(part => part.total !== undefined && part.total !== rows.length)) return { ...current, complete: false };
  return { rows, complete: true, lastPage: 1, total: rows.length, perPage: current.perPage ?? current.rows.length };
}

/**
 * Local filters apply to a bounded range of server pages. On large lists the
 * next/previous controls move by that range, including a short final group.
 * Reverse traversal starts at the tail of the default newest-first inbox.
 */
export async function loadFilteredPages<T extends { id: number }>(
  load: (page: number) => Promise<ResultPage<T>>, page: number, collect: boolean,
  signal: AbortSignal, reverse = false,
) {
  const first = await loadPages(load, collect ? 1 : page, false, signal);
  if (!collect || first.lastPage <= 1) return { ...first, range: "" };
  const groups = Math.ceil(first.lastPage / maxLocalPages);
  const group = Math.min(Math.max(1, page), groups);
  const start = reverse ? Math.max(1, first.lastPage - group * maxLocalPages + 1) : (group - 1) * maxLocalPages + 1;
  const end = reverse ? first.lastPage - (group - 1) * maxLocalPages : Math.min(first.lastPage, start + maxLocalPages - 1);
  const count = end - start + 1;
  const current = await loadPages(async local => {
    const number = start + local - 1;
    const result = number === 1 ? first : await load(number);
    if (result.lastPage !== first.lastPage ||
      (result.total != null && first.total != null && result.total !== first.total)) {
      throw new Error("Siyahı dəyişdi. Nəticələri yenidən yükləyin.");
    }
    return { rows: result.rows, lastPage: count, perPage: result.perPage };
  }, 1, true, signal);
  if (groups === 1 && first.total != null && current.rows.length !== first.total) {
    throw new Error("Siyahı tam yüklənmədi. Yenidən cəhd edin.");
  }
  return {
    ...current, lastPage: groups, complete: groups === 1,
    total: groups === 1 ? current.rows.length : undefined,
    range: groups === 1 ? "" : start === end ? String(start) : start + "–" + end,
  };
}
