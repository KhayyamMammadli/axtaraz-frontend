import { amountInCoins } from "./owner-workspace";
import { bakuDate, bakuTimestamp } from "./business-time";
import type { ReportRow } from "./shop-trial";

export type Traffic = { visits: number; contacts: number };
export function perHundred({ visits, contacts }: Traffic) {
  if (!Number.isSafeInteger(visits) || !Number.isSafeInteger(contacts) || visits < 1 || contacts < 0 || contacts > visits) return;
  return contacts * 100 / visits;
}

// One row per comparable business. Never aggregate their names or show individual results.
export function peerRate(peers: Traffic[]) {
  const valid = peers.filter(row => perHundred(row) !== undefined);
  if (valid.length < 5) return;
  return perHundred(valid.reduce((total, row) => ({
    visits: total.visits + row.visits, contacts: total.contacts + row.contacts,
  }), { visits: 0, contacts: 0 }));
}

export function distribution(values: number[]) {
  const sorted = values.filter(value => Number.isSafeInteger(value) && value > 0).sort((a, b) => a - b);
  const count = sorted.length;
  if (count < 5) return;
  const mid = Math.floor(count / 2);
  return { low: sorted[0], high: sorted[count - 1], count,
    median: Math.round((sorted[mid] + sorted[Math.floor((count - 1) / 2)]) / 2) };
}

export type Delivery = {
  branch?: string; email: string; time: string; frequency: "day" | "week" | "month"; weekday: number;
  source: "all" | "services" | "products"; format: "pdf" | "excel"; enabled: boolean;
};
export const initialDelivery: Delivery = {
  frequency: "week", time: "09:00", weekday: 1, source: "all", email: "", format: "pdf", enabled: true,
};
const day = 86400000;
const mondayIndex = (date: Date) => (date.getUTCDay() + 6) % 7;
const inBaku = (now: number) => new Date(bakuDate(now) + "T00:00:00Z");
const datePart = (date: Date) => date.toISOString().slice(0, 10);

export function nextRun(settings: Delivery, now: number) {
  if (!settings.enabled || !/^([01]\d|2[0-3]):[0-5]\d$/.test(settings.time)) return;
  const date = inBaku(now);
  const atTime = () => bakuTimestamp(datePart(date) + "T" + settings.time);
  if (settings.frequency === "month") date.setUTCDate(1);
  if (settings.frequency === "week") {
    if (!Number.isInteger(settings.weekday) || settings.weekday < 1 || settings.weekday > 7) return;
    date.setUTCDate(date.getUTCDate() + (settings.weekday - 1 - mondayIndex(date) + 7) % 7);
  }
  if (atTime() <= now) {
    if (settings.frequency === "month") date.setUTCMonth(date.getUTCMonth() + 1);
    else date.setUTCDate(date.getUTCDate() + (settings.frequency === "week" ? 7 : 1));
  }
  return atTime();
}

// Use the last complete calendar period in Baku, excluding the delivery day.
export function reportPeriod(settings: Delivery, run: number, rows: ReportRow[]) {
  const start = inBaku(run);
  if (settings.frequency === "month") start.setUTCDate(1);
  if (settings.frequency === "week") start.setUTCDate(start.getUTCDate() - mondayIndex(start));
  const end = datePart(new Date(start.getTime() - day));
  if (settings.frequency === "month") start.setUTCMonth(start.getUTCMonth() - 1);
  else start.setUTCDate(start.getUTCDate() - (settings.frequency === "week" ? 7 : 1));
  const from = datePart(start);
  const prefix = { all: "", services: "X-", products: "M-" }[settings.source];
  const filtered = rows.filter(row => (!settings.branch || row.branch === settings.branch) && row.date >= from && row.date <= end && row.label.startsWith(prefix));
  return { from, end, rows: filtered, revenue: filtered.reduce((sum, row) => sum + row.amount, 0) };
}

type Segment = { sector: string; region: string; period: number };
type Peer = Segment & Traffic & { id: string };
export function comparableTraffic(rows: Peer[], ownId: string, segment: Segment) {
  const peers = new Map<string, Traffic>();
  for (const row of rows) {
    if (!row.id || row.id === ownId || row.region !== segment.region || row.sector !== segment.sector ||
        row.period !== segment.period || perHundred(row) === undefined) continue;
    peers.set(row.id, { visits: row.visits, contacts: row.contacts });
  }
  return { count: peers.size, rate: peerRate([...peers.values()]) };
}

type ComparisonListing = { id: string; owner: string; variant: string; active: boolean; price: number };
export function comparablePrices(rows: ComparisonListing[], own: Pick<ComparisonListing, "owner" | "variant">) {
  const prices = new Map<string, number>();
  for (const row of rows) {
    if (row.id && row.owner && row.owner !== own.owner && row.variant === own.variant && row.active &&
        Number.isSafeInteger(row.price) && row.price > 0) prices.set(row.id, row.price);
  }
  return [...prices.values()];
}

// A price alone cannot identify a listing. With IDs, exclude own offers and count each listing once.
// The shop exports the same listing with an EL- prefix.
function listingCode(id: string) {
  return id.toUpperCase().replace(/^EL-(?=.)/, "");
}

export function pricesById(text: string, ownIds: ReadonlySet<string>) {
  const excluded = new Set(Array.from(ownIds, listingCode));
  const prices = new Map<string, number>();
  let ignored = 0;
  for (const row of text.trim().split(/\r?\n/)) {
    if (!row.trim()) continue;
    const parts = /^#?([a-z0-9_-]{1,64})\s+(\d+(?:[.,]\d{1,2})?)$/i.exec(row.trim());
    if (!parts) return;
    const value = amountInCoins(parts[2]);
    if (!value) return;
    const code = listingCode(parts[1]);
    if (excluded.has(code) || prices.has(code)) { ignored++; continue; }
    prices.set(code, value);
  }
  return { amounts: [...prices.values()], ignored };
}
