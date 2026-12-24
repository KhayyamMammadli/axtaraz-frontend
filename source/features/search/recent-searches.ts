import { parsePastedPlate } from "@/features/listings/registration-plates";
import { filtersToQuery, parseFilters, searchParamsRecord, SORTS } from "./filter-url";
import { SELLER_TYPES } from "./seller-types";
import { numberMask } from "./result-summary";

export const historyLifetime = 30 * 24 * 60 * 60 * 1000;
export const historyKeyFor = (id?: number) => "axtar.recent.v2." + (id ?? "guest");
const prefix = "/full-search?";
const visibleLimit = 5;
const historyLimit = 30;

export type RecentSearch = {
  href: string;
  term: string;
  category?: string;
  summary: string;
  at: number;
};

function sensitive(value: string) {
  // A model followed by a currency range (e.g. Flip 6 150–180 AZN) is not a phone.
  const withoutRange = value.replace(/(\p{L}+)\s+(\d{1,3})\s+\d{1,6}\s*[-–—]\s*\d{1,6}\s*(?:azn|manat|₼)(?=\s|$)/giu, "$1 $2");
  return /@|:\/\/|(?:\d[\s()+.-]*){7}/.test(withoutRange) || Boolean(parsePastedPlate(value))
    || /\b\d{2,3}[ -]?[a-z]{2}[ -]?\d{3}\b/i.test(value);
}

// Rebuild from the same filter schema as results. Never replay a stored URL verbatim.
export function searchSnapshot(href: string, at: number, categoryTitle?: string, details?: string, allowFiltersOnly = false): RecentSearch | undefined {
  if (!href.startsWith(prefix) || href.length > 8192) return;
  const input = new URLSearchParams(href.slice(prefix.length));
  const term = input.get("title")?.trim().replace(/\s+/g, " ") ?? "";
  if ((!allowFiltersOnly && term.length < 2) || term.length > 100 || sensitive(term) || input.has("photo")) return;
  const filters = parseFilters(searchParamsRecord(input));
  const plate = filters.registrationPlate;
  if (plate?.region && plate.firstLetter && plate.secondLetter && plate.serial.length === 3) return;
  if (filters.mobileNumber?.digits.match(/^\d{7}$/)) return;
  const clean = new URLSearchParams(filtersToQuery(new URLSearchParams(), filters));
  for (const key of ["location", "metro"]) {
    for (const place of input.getAll(key)) if (place.trim()) clean.append(key, place.trim());
  }
  for (const [key, value] of clean) {
    if ((key === "location" || key === "metro" || key.startsWith("atext_")) && sensitive(value)) return;
  }
  if (term) clean.set("title", term);
  clean.sort();
  const { priceFrom, priceTo, categoryId, sortBy, adTypes, sellerType } = filters;
  const price = priceFrom && priceTo ? `${priceFrom}–${priceTo} ₼`
    : priceFrom ? `${priceFrom} ₼-dən` : priceTo ? `${priceTo} ₼-dək` : "";
  const count = Object.keys(filters.attrs ?? {}).length + Object.keys(filters.ranges ?? {}).length
    + Number(Boolean(filters.audioType));
  const labels = { offer: "Təklif edilir", wanted: "Axtarılır", lost: "İtkin" };
  const summary = [
    categoryId && categoryTitle, ...clean.getAll("location"), ...clean.getAll("metro"), price,
    adTypes?.map(type => labels[type]).join(", "), sellerType && SELLER_TYPES[sellerType],
    numberMask(filters), count && (details || `${count} filtr`), sortBy && SORTS[sortBy],
  ].filter(Boolean).join(" · ");
  return { href: prefix + clean, term, category: categoryId, summary, at };
}

function identity(item: RecentSearch) {
  const params = new URLSearchParams(item.href.slice(prefix.length));
  params.set("title", item.term.toLocaleLowerCase("az-AZ"));
  return params.toString();
}

function store(key: string, items: RecentSearch[]) {
  try {
    if (!items.length) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(items.map(({ href, at, summary }) => ({ href, at, summary }))));
  } catch { /* Private browsing or a full quota must not block a search. */ }
}

export function readRecent(key?: string, now = Date.now()): RecentSearch[] {
  if (!key) return [];
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const saved: unknown = JSON.parse(raw);
    if (!Array.isArray(saved)) return [];
    const items: RecentSearch[] = [];
    const seen = new Set<string>();
    for (const row of saved.slice(0, historyLimit)) {
      if (!Number.isSafeInteger(row?.at) || row.at > now || now - row.at >= historyLifetime || typeof row.href !== "string") continue;
      const item = searchSnapshot(row.href, row.at);
      if (!item) continue;
      const id = identity(item);
      if (seen.has(id)) continue;
      seen.add(id);
      if (typeof row.summary === "string" && row.summary.length <= 500 && row.summary.trim()) item.summary = row.summary;
      items.push(item);
    }
    // Persist the sanitized URLs, even when no whole entry was dropped.
    if (items.length !== saved.length || items.some((item, index) => item.href !== saved[index].href)) {
      store(key, items);
    }
    return items;
  } catch { return []; }
}

export function visibleHistory(items: RecentSearch[], category?: string) {
  return items.filter(item => !category || item.category === category).slice(0, visibleLimit);
}

export function removeRecent(key: string, category?: string, href?: string) {
  const kept = readRecent(key).filter(item => href ? item.href !== href : category && item.category !== category);
  store(key, kept);
  return kept;
}

export function rememberSearch(key: string | undefined, href: string, categoryTitle?: string, details?: string) {
  if (!key) return;
  const item = searchSnapshot(href, Date.now(), categoryTitle, details);
  if (!item) return;
  const previous = readRecent(key);
  const id = identity(item);
  const duplicate = previous.find(row => identity(row) === id);
  if (!details && duplicate?.summary) item.summary = duplicate.summary;
  store(key, [item, ...previous.filter(row => row !== duplicate)].slice(0, historyLimit));
}
