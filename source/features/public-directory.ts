import { AXTAR_API_BASE_URL } from "./axtar-api";

type Row = { id: number; status?: string };

/** Collect public pages in small batches, preserving API order and deduplicating page boundaries. */
export async function publicDirectory<T extends Row>(resource: "products" | "posts") {
  async function page(number: number) {
    const url = AXTAR_API_BASE_URL + resource + (number === 1 ? "" : "?page=" + number);
    const response = await fetch(url, {
      headers: { Accept: "application/json" }, next: { revalidate: 60 }, signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) throw new Error("Siyahı yüklənmədi.");
    const payload = await response.json();
    if (payload.success === false || !Array.isArray(payload.data)) throw new Error("Siyahı natamamdır.");
    return { rows: payload.data as T[], last: Number(payload.meta?.last_page ?? 1) };
  }
  const first = await page(1);
  if (!Number.isSafeInteger(first.last) || first.last < 0) throw new Error("Səhifə sayı yanlışdır.");
  const rows = new Map<number, T>();
  function add(items: T[]) {
    for (const item of items) {
      if (item && Number.isSafeInteger(item.id) && item.id > 0 && (!item.status || item.status === "active")) rows.set(item.id, item);
    }
  }
  add(first.rows);
  for (let start = 2; start <= first.last; start += 4) {
    const batch = await Promise.all(Array.from({ length: Math.min(4, first.last - start + 1) }, (_, i) => page(start + i)));
    batch.forEach(result => add(result.rows));
  }
  return Array.from(rows.values());
}
