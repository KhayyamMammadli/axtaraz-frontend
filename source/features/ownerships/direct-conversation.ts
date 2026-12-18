import { maxLocalPages, readPage } from "@/features/messages/paged-results";

function positiveId(value: unknown) {
  const id = typeof value === "string" && /^[1-9]\d*$/.test(value) ? Number(value) : value;
  return typeof id === "number" && Number.isSafeInteger(id) && id > 0 ? id : null;
}

// Never treat an ad discussion, an incoming customer question or an incomplete row as a shop inbox.
export function directConversation(row: Record<string, unknown>, business: number, customer: number) {
  if (row.type !== "business" || positiveId(row.ownership_id) !== business || positiveId(row.created_by_id) !== customer ||
      row.product_id != null || row.product_params != null || row.blocked || row.inactive) return null;
  return positiveId(row.id);
}

// The proxy currently exposes only the paginated list. Retain just the matching ID and stop at the first match.
export async function findDirectConversation(business: number, customer: number, signal: AbortSignal,
  load: (page: number, signal: AbortSignal) => Promise<{ data?: unknown }>) {
  if (!positiveId(business) || !positiveId(customer)) return null;
  for (let page = 1; page <= maxLocalPages; page++) {
    signal.throwIfAborted();
    const response = await load(page, signal);
    signal.throwIfAborted();
    const result = readPage(Array.isArray(response.data) ? response : response.data,
      row => directConversation(row, business, customer));
    if (result.rows.length) return result.rows[0];
    if (page >= result.lastPage) return null;
  }
  throw new Error("Söhbəti yoxlamaq mümkün olmadı.");
}
