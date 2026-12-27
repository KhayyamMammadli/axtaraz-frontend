import { isPropertyCategory } from "@/features/search/property-filter-fields";
import { TRANSPORT_CARS_CATEGORY } from "@/features/search/transport-filter-fields";
import { searchSnapshot } from "@/features/search/recent-searches";

export const supportsPriceHistory = (category?: string) => category === TRANSPORT_CARS_CATEGORY || isPropertyCategory(category);
export const frequencies = {
  instant: "Dərhal", daily: "Gündə bir dəfə", weekly: "Həftədə bir dəfə", monthly: "Ayda bir dəfə",
} as const;
export type Frequency = keyof typeof frequencies;
export type Subscription = {
  id?: string;
  href: string;
  label: string;
  frequency: Frequency;
  paused: boolean;
  since: number;
  expiresAt?: number;
  known: string[];
  unread: string[];
};

export function subscriptionTarget(href: string, title?: string, details?: string) {
  const snapshot = searchSnapshot(href, 0, title, undefined, true);
  if (!snapshot || (snapshot.category && !/^[1-9]\d*$/.test(snapshot.category))) return;
  const params = new URLSearchParams(snapshot.href.split("?")[1]);
  params.delete("sort");
  // A page number or sort order alone cannot define a saved search.
  if (!params.size) return;
  const term = snapshot.term.toLocaleLowerCase("az-AZ");
  if (term) params.set("title", term);
  const clean = "/full-search?" + params;
  const summary = searchSnapshot(clean, 0, title, details, true)?.summary.replace(
    /\b\d{5,}\b/g, amount => Number(amount).toLocaleString("de-DE"),
  );
  return { href: clean, label: [snapshot.term, summary].filter(Boolean).join(" · ") };
}

export function nextCheck(since: number, frequency: Frequency) {
  if (frequency === "instant") return since;
  if (frequency !== "monthly") return since + (frequency === "daily" ? 1 : 7) * 86_400_000;
  const date = new Date(since);
  const day = date.getDate();
  date.setDate(1);
  date.setMonth(date.getMonth() + 1);
  const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  date.setDate(Math.min(day, lastDay));
  return date.getTime();
}

export const subscriptionDays = [5, 15, 30] as const;

export function subscriptionEnd(days: number, now: number) {
  return days > 0 ? now + days * 86_400_000 : undefined;
}

export function fitsTerm(frequency: Frequency, expiresAt: number | undefined, now: number) {
  return expiresAt === undefined || nextCheck(now, frequency) < expiresAt;
}

// Compare the actual filtered rows. A change in the total alone cannot identify a new match.
export function reconcile(row: Subscription, ids: string[], now: number): Subscription {
  if (row.paused || (row.expiresAt !== undefined && now >= row.expiresAt) || now < nextCheck(row.since, row.frequency)) return row;
  const known = new Set(row.known);
  const present = new Set(ids);
  const fresh = [...present].filter(id => !known.has(id));
  if (!fresh.length && row.frequency === "instant") return row;
  return { ...row, known: [...known, ...fresh], since: now, unread: [...row.unread, ...fresh] };
}

export type PricePoint = { at: number; amount: number };
export type PriceWatch = {
  href: string;
  label: string;
  points: PricePoint[];
  watching: boolean;
  drop?: number;
};
export function observe(row: PriceWatch, amount: number, now: number): PriceWatch {
  const last = row.points.at(-1);
  if (!Number.isFinite(amount) || amount <= 0 || last?.amount === amount || (last && last.at >= now)) return row;
  return {
    ...row, points: [...row.points, { amount, at: now }],
    drop: row.watching && last && last.amount > amount ? last.amount - amount : undefined,
  };
}

function ids(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(id => typeof id === "string" && id.length <= 128);
}
function validStoredId(id: unknown) {
  return id === undefined || (typeof id === "string" && /^[a-f0-9-]{36}$/.test(id));
}

function validTimestamp(value: unknown) {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0 && Number.isFinite(new Date(value).getTime());
}

function validListingPath(href: unknown) {
  if (typeof href !== "string" || !/^\/(?:sample-ad|ad)\/[^/\\?#\s\u0000-\u001f\u007f]+$/.test(href)) return false;
  // A single or double dot would resolve to the directory instead of a listing.
  return !/^(?:\.|%2e){1,2}$/i.test(href.slice(href.lastIndexOf("/") + 1));
}

export function validSubscriptions(value: unknown, now = Date.now()): Subscription[] {
  if (!Array.isArray(value)) return [];
  return value.filter(row => typeof row?.href === "string" && subscriptionTarget(row.href)?.href === row.href
    && validStoredId(row.id)
    && typeof row.label === "string" && typeof row.frequency === "string" && Object.hasOwn(frequencies, row.frequency)
    && typeof row.paused === "boolean" && validTimestamp(row.since)
    && (row.expiresAt === undefined || (validTimestamp(row.expiresAt) && row.expiresAt > now))
    && ids(row.known) && ids(row.unread));
}
export function validPrices(value: unknown): PriceWatch[] {
  if (!Array.isArray(value)) return [];
  return value.filter(row => validListingPath(row?.href)
    && validStoredId(row.id)
    && typeof row.label === "string" && typeof row.watching === "boolean"
    && (row.drop === undefined || Number.isFinite(row.drop))
    && Array.isArray(row.points) && row.points.length > 0
    && row.points.every((p: PricePoint) => validTimestamp(p?.at) && Number.isFinite(p.amount) && p.amount > 0));
}
