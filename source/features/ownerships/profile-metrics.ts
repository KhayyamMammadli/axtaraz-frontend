"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { businessViews, validCount as count } from "./profile-metrics-counts";
import type { LocalProfile } from "./profile-card-data";

type Profile = {
  id: number;
  profile_views?: number | null;
  products_views_sum?: number | null;
};

export const networkFields = {
  Instagram: "instagram", LinkedIn: "linkedin", Facebook: "facebook",
  TikTok: "tiktok", YouTube: "youtube", X: "x",
} as const;
const keys = {
  ...networkFields, follow: "follows", telegram: "telegram",
  view: "views", reveal: "reveals", click: "clicks",
  whatsapp: "whatsapp", message: "messages", email: "emails",
  website: "website", social: "social", download: "downloads", scan: "scans",
} as const;
type Event = keyof typeof keys;
type Action = Exclude<Event, "view">;
export type Counts = Record<(typeof keys)[Event] | "contactVisits", number>;
type Store = Pick<Storage, "getItem" | "setItem">;
export const emptyProfileCounts: Counts = {
  views: 0, reveals: 0, clicks: 0, whatsapp: 0, messages: 0, emails: 0, website: 0,
  instagram: 0, linkedin: 0, facebook: 0, tiktok: 0, youtube: 0, x: 0, follows: 0, telegram: 0,
  social: 0, downloads: 0, scans: 0, contactVisits: 0,
};
// Start a fresh measurement period. Previous totals had no visit-level attribution.
const demoKey = "axtar:demo:aveo-academy:profile-metrics:v2";

// Each mount is a visit. No phone number, user identity or visit identifier is persisted.
export type ProfileVisit = { day?: number; contacted?: boolean; scanned?: boolean };

export function readDemoCounts(storage?: Store, fallback = emptyProfileCounts): Counts {
  let previous: Partial<Counts> = {};
  try {
    const raw = storage?.getItem(demoKey);
    if (raw) previous = JSON.parse(raw) ?? {};
  } catch { /* Keep the current visit's counters if storage is unavailable. */ }

  const next = { ...emptyProfileCounts };
  for (const key of Object.keys(next) as (keyof Counts)[]) {
    // Reads may succeed after a write failed, so prefer the newer total.
    next[key] = Math.max(count(previous[key]) ?? 0, fallback[key]);
  }
  return next;
}

export function incrementDemoCounts(
  storage: Store | undefined,
  event: Event,
  fallback = emptyProfileCounts,
  visit: ProfileVisit = {},
): Counts {
  const next = readDemoCounts(storage, fallback);
  const increment = (key: keyof Counts) => {
    next[key] = Math.min(Number.MAX_SAFE_INTEGER, next[key] + 1);
  };
  if (event === "scan" && visit.scanned) return next;
  if (event === "scan") visit.scanned = true;
  increment(keys[event]);
  if (Object.hasOwn(networkFields, event)) increment("social");
  if (!visit.contacted && ["click", "message", "email", "whatsapp", "telegram"].includes(event)) {
    increment("contactVisits");
    visit.contacted = true;
  }
  try { storage?.setItem(demoKey, JSON.stringify(next)); } catch { /* Fall back to memory. */ }
  return next;
}

// Keep the original lifetime counters intact. Older clicks have no known date.
const dailyKey = demoKey + ":daily";
export type DailyTotals = Record<string, Counts>;
const calendar = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Baku" });
export function bakuDay(date = new Date()) {
  return Date.parse(calendar.format(date)) / 86400000;
}

function readHistory(storage?: Store): DailyTotals {
  const days: DailyTotals = {};
  try {
    const raw = storage?.getItem(dailyKey);
    if (!raw) return days;
    const today = bakuDay();
    for (const [key, values] of Object.entries(JSON.parse(raw))) {
      if (!/^\d+$/.test(key) || +key > today || +key <= today - 730 || !values || typeof values !== "object") continue;
      const day = { ...emptyProfileCounts };
      for (const field of Object.keys(day) as (keyof Counts)[]) {
        day[field] = count((values as Partial<Counts>)[field]) ?? 0;
      }
      days[key] = day;
    }
  } catch { /* No reliable dated data. */ }
  return days;
}

function recordDay(storage: Store | undefined, event: Event, visit: ProfileVisit) {
  if (!storage) return;
  const history = readHistory(storage);
  const day = visit.day ?? bakuDay();
  history[day] = incrementDemoCounts(undefined, event, history[day], { ...visit });
  try { storage.setItem(dailyKey, JSON.stringify(history)); } catch { /* Lifetime totals still work. */ }
}

export function periodCounts(history: DailyTotals, days: number, today = bakuDay()) {
  const totals = { ...emptyProfileCounts };
  const previous = { ...emptyProfileCounts };
  const start = today - days + 1;
  let first = Infinity;
  for (const [key, values] of Object.entries(history)) {
    const day = Number(key);
    first = Math.min(day, first);
    if (day > today || day < start - days) continue;
    const target = day >= start ? totals : previous;
    for (const field of Object.keys(target) as (keyof Counts)[]) target[field] += values[field];
  }
  return { totals, first, previous: first <= start - days ? previous : undefined };
}

// Local previews have no server ID. Keep their visits separate from published metrics.
export function usePreviewViews(profile?: LocalProfile) {
  const visit = useRef<LocalProfile | undefined>(undefined);
  const [counter, setCounter] = useState<{ profile: LocalProfile; value: number }>();
  useEffect(() => {
    if (!profile) {
      visit.current = undefined;
      return;
    }
    const key = `axtar:preview:${profile}:views`;
    const update = (value: number) => setCounter({ profile, value });
    try {
      const previous = count(Number(window.localStorage.getItem(key))) ?? 0;
      if (visit.current !== profile) {
        const next = Math.min(previous + 1, Number.MAX_SAFE_INTEGER);
        window.localStorage.setItem(key, String(next));
        visit.current = profile;
        update(next);
      }
    } catch { return; }
    function sync(event: StorageEvent) {
      if (event.key === key) update(count(Number(event.newValue)) ?? 0);
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [profile]);
  if (!profile || counter?.profile !== profile) return null;
  const text = counter.value.toLocaleString("az-AZ");
  return { text, explanation: `Bu brauzerdə profilə ${text} baxış. Yalnız önbaxış üçün sayılır.` };
}

export function useProfileMetrics(
  { id, profile_views, products_views_sum }: Profile,
  ownerPreview = false,
  inventoryViews?: number | null,
  checkingAccess = false,
) {
  // Browser-only demo counts belonged to the removed development profile; published profiles use the API counts
  const local = false as boolean;
  const observing = useRef(false);
  const [history, setHistory] = useState<DailyTotals>({});
  const [counts, setCounts] = useState<Counts | null>(null);
  const current = useRef<Counts | null>(null);
  const visit = useRef<ProfileVisit>({});

  const add = useCallback((event: Event) => {
    if (event === "scan" && visit.current.scanned) return;
    let storage: Storage | undefined;
    try { storage = window.localStorage; } catch { /* Storage access may be disabled. */ }
    if (!current.current) {
      visit.current.day = bakuDay();
      recordDay(storage, "view", visit.current);
    }
    if (event !== "view") recordDay(storage, event, visit.current);
    const previous = current.current ?? incrementDemoCounts(storage, "view");
    current.current = event === "view" ? previous : incrementDemoCounts(storage, event, previous, visit.current);
    setCounts(current.current);
  }, []);

  useEffect(() => {
    if (checkingAccess) return;
    if (!local) {
      current.current = null;
      visit.current = {};
    } else if (ownerPreview) {
      let storage: Storage | undefined;
      try { storage = window.localStorage; } catch { /* Browser storage unavailable. */ }
      setHistory(readHistory(storage));
      current.current = readDemoCounts(storage);
      setCounts(current.current);
    } else if (!current.current || observing.current) {
      current.current = null;
      visit.current = {};
      add("view");
    }
    observing.current = ownerPreview;
  }, [add, local, ownerPreview, checkingAccess]);

  useEffect(() => {
    if (!local) return;
    function sync(event: StorageEvent) {
      if (event.key === dailyKey && ownerPreview) {
        setHistory(readHistory(event.storageArea ?? undefined));
        return;
      }
      if (event.key !== demoKey || !event.newValue) return;
      try {
        const incoming = JSON.parse(event.newValue);
        if (!incoming || typeof incoming !== "object") return;
        const next = { ...emptyProfileCounts };
        for (const key of Object.keys(next) as (keyof Counts)[]) {
          next[key] = Math.max(count(incoming[key]) ?? 0, current.current?.[key] ?? 0);
        }
        current.current = next;
        setCounts(next);
      } catch { /* Ignore malformed data from another tab. */ }
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [local, ownerPreview]);

  const record = useCallback((event: Action) => {
    if (local && !ownerPreview && !checkingAccess && typeof window !== "undefined") add(event);
  }, [add, local, ownerPreview, checkingAccess]);

  const published = Number.isSafeInteger(id) && id > 0;
  const views = published
    ? businessViews(profile_views, products_views_sum, inventoryViews)
    : businessViews(local ? counts?.views : null, null, null);
  return {
    ...(local && counts ? counts : emptyProfileCounts),
    local, history,
    ...views,
    record,
  };
}

// Counts must come from a single period and scope. Never estimate from summed clicks.
export function contactRate(contacted: unknown, total: unknown) {
  const numerator = count(contacted);
  const denominator = count(total);
  if (numerator === null || !denominator || numerator > denominator) return null;
  return (numerator * 100 / denominator).toLocaleString("az-AZ", { maximumFractionDigits: 1 }) + "%";
}

export const ownerMetrics = {
  profile_views: "Profilə baxış",
  products_views_sum: "Elanlara baxış",
  profile_unique_visitors: "Fərqli ziyarətçilər",
  views: "Ümumi baxış",
  phone_reveals: "Telefon nömrəsinin açılması",
  card_downloads: "Vizit kartı yükləmələri",
  follow_clicks: "«İzlə» düyməsinə klik",
  favorites: "Seçilmişlərə əlavə",
  followers: "İzləyicilər",
  inquiries: "Müraciətlər",
  phone_clicks: "Zəng düyməsinə klik",
  message_clicks: "Daxili mesaja keçid",
  whatsapp_clicks: "WhatsApp-a keçid",
  telegram_clicks: "Telegram-a keçid",
  email_clicks: "E-poçt düyməsinə klik",
  connected_calls: "Baş tutmuş zənglər",
  messages_sent: "Göndərilmiş mesajlar",
  website_clicks: "Biznesin saytına keçid",
  qr_visits: "QR kodla profilə giriş",
  social_clicks: "Sosial şəbəkələrə keçid",
  profile_contact_visits: "Əlaqəyə keçilən ziyarətlər",
  profile_contact_visitors: "Əlaqə düyməsinə basanlar",
} as const;
export type OwnerMetrics = Partial<Record<keyof typeof ownerMetrics, number>>;

export function ownerProfileStats(item: OwnerMetrics) {
  return {
    visits: contactRate(item.profile_contact_visits, item.profile_views),
    visitors: contactRate(item.profile_contact_visitors, item.profile_unique_visitors),
    hasValue: (key: keyof OwnerMetrics) => count(item[key]) !== null,
  };
}
