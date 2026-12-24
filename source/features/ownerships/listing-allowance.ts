import { loadAccountBusiness, currentBalance } from "./business-plans";

export function listingAllowance(row: Awaited<ReturnType<typeof loadAccountBusiness>>, now = Date.now()) {
  const active = currentBalance(row);
  if (!active) return;
  if (active.end && /(?:Z|[+-]\d{2}:\d{2})$/.test(active.end) && !(Date.parse(active.end) > now)) return;
  const limit = row.listings?.limit;
  if (limit != null && (!Number.isSafeInteger(limit) || limit < active.remaining)) return;
  return active.remaining;
}

export async function readAllowance(id: number, signal: AbortSignal) {
  try {
    const row = await loadAccountBusiness(id, signal);
    return listingAllowance(row);
  } catch {
    // Legacy packages may have no numeric quota. Only the server may grant a listing.
    return undefined;
  }
}
