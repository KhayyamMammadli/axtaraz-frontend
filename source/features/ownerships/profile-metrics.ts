"use client";

import { useEffect, useRef, useState } from "react";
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
export const emptyProfileCounts: Counts = {
  views: 0, reveals: 0, clicks: 0, whatsapp: 0, messages: 0, emails: 0, website: 0,
  instagram: 0, linkedin: 0, facebook: 0, tiktok: 0, youtube: 0, x: 0, follows: 0, telegram: 0,
  social: 0, downloads: 0, scans: 0, contactVisits: 0,
};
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
  inventoryViews?: number | null,
) {
  const published = Number.isSafeInteger(id) && id > 0;
  return {
    ...emptyProfileCounts,
    ...(published ? businessViews(profile_views, products_views_sum, inventoryViews) : businessViews(null, null, null)),
    // Visitor actions are counted by the API; the profile page has nothing to store in the browser
    record: (event: Action) => void event,
  };
}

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
