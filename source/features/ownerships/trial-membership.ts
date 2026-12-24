import { validActivity, validProfile } from "./trial-storage";
import type { Activity, PageRef } from "./trial-page";
import { activeVip, adEnd, trialUsage, validAd, validRate, trialAdCost, trialBumpPrice, vipEnd, type TrialAd, type TrialVipRate } from "./trial-ads";
import { packageQuotes, periods, plans, type PackageQuote } from "./package-match";

const day = 86_400_000;
export type TrialTerm = { start: number; days: number };
type Upgrade = { from: string; at: number };
export type TrialMembership = {
  name: string;
  slug: string;
  term: TrialTerm;
  next?: TrialTerm & { slug?: string };
  upgrades?: Upgrade[];
  listings?: TrialAd[];
  profile?: PageRef;
  activity?: Activity;
};
export const termEnd = (term: TrialTerm) => term.start + term.days * day;
export const businessKey = (name: string) => name.trim().replace(/\s+/g, " ").normalize().toLocaleLowerCase("az");

function validTerm(value: unknown): value is TrialTerm {
  if (!value || typeof value !== "object" || !("start" in value) || !("days" in value)) return false;
  return typeof value.start === "number" && Number.isSafeInteger(value.start) && value.start > 0 &&
    value.start < 8.64e15 - 360 * day && typeof value.days === "number" && periods.includes(value.days);
}

const tier = (slug: string) => plans.findIndex(plan => plan.slug === slug);

function validHistory(row: TrialMembership) {
  const history = row.upgrades;
  if (history === undefined) return true;
  return Array.isArray(history) && history.length < plans.length && history.every((entry, i) =>
    Number.isSafeInteger(entry?.at) && entry.at >= (history[i-1]?.at ?? row.term.start) &&
    entry.at < termEnd(row.term) && tier(entry.from) >= 0 && tier(entry.from) < tier(history[i+1]?.from ?? row.slug));
}

// Local simulations only. Rebuild money and quota from the fixed catalog.
export function readMemberships(raw: string | null, mode: "read" | "update" = "read"): TrialMembership[] {
  if (!raw) return [];
  const data: unknown = JSON.parse(raw);
  if (!Array.isArray(data)) throw new Error("Invalid package list");
  const rows = data.filter(row => row && typeof row.name === "string" && row.name.trim() &&
    (row.listings === undefined || (Array.isArray(row.listings) && row.listings.every(validAd))) &&
    validProfile(row.profile) && validActivity(row.activity) &&
    tier(row.slug) >= 0 && validTerm(row.term) && validHistory(row) &&
    (row.next === undefined || (validTerm(row.next) && row.next.start === termEnd(row.term) &&
      (row.next.slug === undefined || tier(row.next.slug) >= 0))));
  if (mode === "update" && rows.length !== data.length) throw new Error("Incomplete trial data");
  return rows;
}

export function currentMembership(row: TrialMembership, now: number) {
  if (row.next && row.next.start <= now) {
    const { slug, ...term } = row.next;
    return { ...row, slug: slug ?? row.slug, term, upgrades: undefined, next: undefined };
  }
  return row;
}

// Repaint at the next day, renewal, ad or VIP expiry boundary.
export function nextMembershipChange(row: TrialMembership, now: number) {
  const remaining = termEnd(currentMembership(row, now).term) - now;
  let next = remaining > 0 ? now + (remaining % day || day) : Infinity;
  for (const ad of row.listings ?? []) {
    if (adEnd(ad) <= now) continue;
    const vip = activeVip(ad, now);
    next = Math.min(next, vip ? vipEnd(vip) : adEnd(ad));
  }
  return next;
}

// A started package day counts as one remaining day, as on the countdown.
// Accumulate day-weighted differences before rounding to avoid a benefit from splitting upgrades.
function allowances(row: TrialMembership, quotes: PackageQuote[]) {
  const history = row.upgrades ?? [];
  const base = quotes[tier(history[0]?.from ?? row.slug)];
  const { days } = row.term;
  let ads = base.ads * days;
  let credit = base.credit * days;
  let price = base.price * days;
  for (const [index, step] of history.entries()) {
    const before = quotes[tier(step.from)];
    const after = quotes[tier(history[index + 1]?.from ?? row.slug)];
    const left = Math.ceil((termEnd(row.term) - step.at) / day);
    ads += (after.ads - before.ads) * left;
    credit += (after.credit - before.credit) * left;
    price += (after.price - before.price) * left;
  }
  return { limit: Math.floor(ads / days), creditCoins: Math.round(credit * 100 / days), paidCoins: Math.round(price * 100 / days) };
}

export function membershipSummary(row: TrialMembership, now: number) {
  const active = currentMembership(row, now);
  const end = termEnd(active.term);
  const totalEnd = active.next ? termEnd(active.next) : end;
  const quotes = packageQuotes(active.term.days);
  const plan = quotes[tier(active.slug)];
  const { limit, creditCoins, paidCoins } = allowances(active, quotes);
  const currentDays = Math.max(0, Math.ceil((end - now) / day));
  const days = Math.max(0, Math.ceil((totalEnd - now) / day));
  const { used, spent } = trialUsage(row.listings ?? [], active.term.start, now);
  const remaining = days ? Math.max(0, limit - used) : 0;
  const balance = days ? Math.max(0, creditCoins - spent) / 100 : 0;
  return { plan, limit, paidCoins, end, totalEnd, days, currentDays, next: active.next, remaining, balance };
}

export function activateTrial(rows: TrialMembership[], name: string, plan: PackageQuote, now: number) {
  const key = businessKey(name);
  if (!key) return;
  const previous = rows.find(row => businessKey(row.name) === key);
  if (previous && termEnd(previous.next ?? previous.term) > now) return;
  const row = { profile: previous?.profile, activity: previous?.activity, listings: previous?.listings, name: name.trim(), slug: plan.slug, term: { start: now, days: plan.days } };
  return [row, ...rows.filter(r => r !== previous)];
}

export function renewTrial(rows: TrialMembership[], expected: TrialMembership, days: number, now: number) {
  const row = rows.find(r => r.name === expected.name);
  if (!row || !periods.includes(days)) return;
  const current = currentMembership(row, now);
  if (current.slug !== expected.slug || current.next || current.term.start !== expected.term.start || current.term.days !== expected.term.days) return;
  const end = termEnd(current.term);
  const renewed = now < end ? { ...current, next: { start: end, days } } :
    { ...current, term: { start: now, days }, upgrades: undefined };
  return [renewed, ...rows.filter(r => r !== row)];
}

type TrialAction =
  | { kind: "publish"; category?: TrialAd["kind"]; id: string; title: string; price: number }
  | { kind: "bump"; id: string; confirmedExtra: number }
  | { kind: "vip"; id: string; rate: TrialVipRate; confirmedExtra?: number };

// Recheck term and allowances on the latest stored copy, not the open dialog.
export function applyTrialAction(rows: TrialMembership[], expected: TrialMembership, action: TrialAction, now: number) {
  const row = rows.find(item => item.name === expected.name);
  if (!row) return;
  const current = currentMembership(row, now);
  if (current.slug !== expected.slug || current.term.start !== expected.term.start || now < current.term.start || now >= termEnd(current.term)) return;
  const { plan, remaining, balance } = membershipSummary(current, now);
  const listings = current.listings ?? [];
  const found = listings.find(ad => ad.id === action.id);
  let updated: TrialAd[];
  if (action.kind === "publish") {
    if (action.category === "job" && !plan.ids.has(41)) return;
    const ad = { ...(action.category && { kind: action.category }), id: action.id, title: action.title.trim(), price: action.price, at: now, promotions: [] };
    if (found || !remaining || !validAd(ad)) return;
    updated = [ad, ...listings];
  } else {
    if (!found || now < found.at || now >= adEnd(found)) return;
    if (action.kind === "vip" && (activeVip(found, now) || !validRate(action.rate))) return;
    const amount = action.kind === "vip" ? action.rate.amount : trialBumpPrice;
    const discount = plan.adDiscount;
    const cost = trialAdCost(balance, amount, discount);
    // Require consent to the exact shortfall in qəpik, even if another tab just spent credit.
    const extra = Math.round(cost.payable * 100);
    if (extra !== (action.confirmedExtra ?? 0)) return;
    const charge = { at: now, amount, discount, extra, debit: Math.round(cost.debit * 100) };
    if (action.kind === "bump") {
      const previous = expected.listings?.find(ad => ad.id === action.id);
      if (!previous || previous.bumps?.length !== found.bumps?.length) return;
      const bumped = { ...found, bumps: [...(found.bumps ?? []), charge] };
      if (!validAd(bumped)) return;
      updated = [bumped, ...listings.filter(ad => ad !== found)];
    } else {
      const vip = { ...charge, days: action.rate.days };
      const promoted = { ...found, promotions: [...found.promotions, vip] };
      if (!validAd(promoted)) return;
      updated = listings.map(ad => ad === found ? promoted : ad);
    }
  }
  return rows.map(item => item === row ? { ...current, listings: updated } : item);
}
