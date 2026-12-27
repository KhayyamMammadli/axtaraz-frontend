import { accountJson } from "@/features/auth/account-scope";
import type { MenuSettings } from "./profile-menu";

/** Sections the owner fills. Each one is opened by the package and is shown after the admin approves it. */
export const pageSections = ["faq", "videos", "certificates", "partners", "team", "branches", "jobs", "works"] as const;
export type SectionKey = typeof pageSections[number];
export type PageRow = Record<string, string | boolean | null | undefined>;
export type OwnerSection = {
  allowed: boolean; max: number; status: "pending" | "approved" | "rejected" | null; reason: string | null;
  published: PageRow[]; rows: PageRow[];
};
export type OwnerPage = {
  /** The package runs: only then the page shows its sections */
  active: boolean;
  features: Record<string, string | boolean | number>;
  sections: Record<SectionKey, OwnerSection>;
  menu: { order: string[]; hidden: string[] } | null;
  home: { order: string[]; hidden: string[]; picks?: string[] } | null;
  areas: (string | number)[] | null;
  options: { delivery: boolean; credit: boolean };
};
export type PageSettings = Partial<Pick<OwnerPage, "menu" | "home" | "options">> & { areas?: string[] };

async function call<T>(url: string, method = "GET", body?: unknown, signal?: AbortSignal): Promise<T & { data: any }> {
  const { response, payload } = await accountJson(url, {
    method, signal: signal ?? AbortSignal.timeout(35000),
    ...(body === undefined ? {} : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
  });
  if (!response.ok || payload?.success !== true) throw new Error(payload?.message || "Sorğu tamamlanmadı. Yenidən cəhd edin.");
  return payload;
}
const own = (id: number, path: string) => `/api/my/ownerships/${id}/${path}`;

export const loadOwnerPage = async (id: number, signal?: AbortSignal) => (await call(own(id, "page"), "GET", undefined, signal)).data as OwnerPage;

export async function saveSection(id: number, section: SectionKey, rows: PageRow[], traceId?: string) {
  return (await call(own(id, "page/" + section), "PUT", { rows, ...(traceId ? { trace_id: traceId } : {}) })).data as OwnerSection;
}

export async function savePageSettings(id: number, settings: PageSettings) {
  await call(own(id, "page/settings"), "PUT", settings);
}

/** The part of the menu settings the API keeps */
export function menuBody({ order, hidden }: MenuSettings) {
  return { order, hidden };
}
export function homeBody({ order, hidden, picks }: MenuSettings) {
  return { order, hidden, ...(picks ? { picks: picks.slice(0, 12) } : {}) };
}

export type OwnerReview = {
  id: number; stars: number; text: string | null; author_name: string | null; published_at: string | null;
  reply: string | null; replied_at: string | null;
  reply_pending: string | null; reply_status: string | null; reply_reason: string | null;
};
export type OwnerReviews = {
  data: OwnerReview[]; allowed: boolean; can_reply: boolean;
  summary: { visible: boolean; threshold: number; average: number | null; count: number | null; stars: Record<string, number> | null };
  meta: { current_page: number; last_page: number; total: number };
};
export const loadOwnerReviews = (id: number, page: number, signal?: AbortSignal) =>
  call<OwnerReviews>(own(id, "reviews?page=" + page), "GET", undefined, signal);
export const replyToReview = (id: number, review: number, text: string) => call(own(id, `reviews/${review}/reply`), "PUT", { text });

export type AdLink = { id: number; name: string; url: string; visits: number; contacts: number; phone: number; whatsapp: number; message: number; created_at: string };
export type OwnerClicks = {
  period: { days?: number; from?: string; to?: string };
  views: number; visits: number;
  channels: Record<string, number> | null;
  timeline: { date: string; views: number; clicks: number }[] | null;
  contact_rate: { contacts: number; visits: number; percent: number } | null;
  links: AdLink[] | null;
};
export const loadOwnerClicks = async (id: number, days: number, signal?: AbortSignal) =>
  (await call(own(id, "clicks?days=" + days), "GET", undefined, signal)).data as OwnerClicks;
export const addAdLink = (id: number, name: string) => call(own(id, "ad-links"), "POST", { name });
export const renameAdLink = (id: number, link: number, name: string) => call(own(id, "ad-links/" + link), "PUT", { name });
export const removeAdLink = (id: number, link: number) => call(own(id, "ad-links/" + link), "DELETE");

export type MyReview = { id: number; stars: number; text: string | null; text_status: "none" | "pending" | "approved" | "rejected"; text_reason: string | null };
const review = (id: number) => `/api/ownerships/${id}/my-review`;
export const loadMyReview = async (id: number, signal?: AbortSignal) => (await call(review(id), "GET", undefined, signal)).data as MyReview | null;
export const saveMyReview = async (id: number, stars: number, text: string) =>
  (await call(review(id), "POST", { stars, ...(text.trim() ? { text: text.trim() } : {}) })).data as MyReview;
export const removeMyReview = (id: number) => call(review(id), "DELETE");
