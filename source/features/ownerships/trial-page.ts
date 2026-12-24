import { addView, type ViewDays } from "./business-insights";
import { supportChange, type SupportTrial, type SupportEvent } from "./advanced-support-trial";
import { bakuTimestamp } from "./business-time";
import { businessPhoneNumber } from "./business-contact";
import { adEnd, type TrialAd } from "./trial-ads";
import { businessKey, currentMembership, membershipSummary, type TrialMembership } from "./trial-membership";
import type { Product } from "./shop-trial";

export type PageRef = { id: string; version: string; slogan: string };
export type Article = { id: string; type: "post" | "campaign"; title: string; body: string; until?: number };
export type Ticket = {
  id: string;
  kind: "message" | "price" | "callback" | "support";
  text: string;
  ad?: string;
  phone?: string;
  when?: string;
  consent?: boolean;
  created: number;
  answer?: string;
  closed?: number;
};
type Review = { user: number; stars: number; text: string; reply?: string };
export const contactLabels = {
  message: "Axtar.az-da mesaj", whatsapp: "WhatsApp", email: "E-poçt", telegram: "Telegram",
  price: "Qiymət sorğusu", callback: "Geri zəng",
};
export type ContactChannel = keyof typeof contactLabels;
export type Activity = {
  viewDays?: ViewDays;
  support?: SupportTrial;
  articles?: Article[];
  tickets?: Ticket[];
  reviews?: Review[];
  following?: boolean;
  views?: Record<string, number>;
  reveals?: number;
  calls?: number;
  contacts?: Partial<Record<ContactChannel, number>>;
  trackedVisits?: number;
  contactVisits?: number;
};
export type PageAction =
  | { type: "help"; event: SupportEvent }
  | { type: "article"; item: Article }
  | { type: "remove"; id: string }
  | { type: "ticket"; item: Ticket }
  | { type: "answer"; id: string; text: string; close: boolean }
  | { type: "review"; item: Review }
  | { type: "reply"; user: number; review: string; text: string }
  | { type: "follow" | "reveal" }
  | { type: "click"; channel?: ContactChannel; first?: boolean }
  | { type: "view"; id: string }
  | { type: "prices"; products: Product[]; previous: Product[] };

export const profilePath = (id: string) => "/ownerships/create/businesses/" + encodeURIComponent(id);
export const activeListings = (row: TrialMembership, now: number) =>
  (row.listings ?? []).filter((ad) => ad.at <= now && adEnd(ad) > now);
export const sku = (ad: TrialAd) => "EL-" + ad.id.toUpperCase();
export const trialProducts = (ads: TrialAd[]): Product[] =>
  ads
    .filter((ad) => !ad.kind || ad.kind === "product")
    .map((ad) => ({ sku: sku(ad), title: ad.title, price: ad.price, stock: 1 }));

export function attachProfile(
  rows: TrialMembership[],
  expected: TrialMembership,
  ref: PageRef,
  name: string,
  now: number,
) {
  const row = rows.find((item) => item.name === expected.name);
  const key = businessKey;
  if (
    !row ||
    !key(name) ||
    name.length > 100 ||
    row.profile?.version !== expected.profile?.version ||
    (row.profile && row.profile.id !== ref.id) ||
    rows.some((r) => r !== row && (key(r.name) === key(name) || r.profile?.id === ref.id))
  )
    return;
  const current = currentMembership(row, now);
  if (
    current.slug !== expected.slug ||
    current.term.start !== expected.term.start ||
    !membershipSummary(current, now).currentDays
  )
    return;
  return rows.map((r) => (r === row ? { ...current, name: name.trim(), profile: ref } : r));
}

export function pageAction(
  row: TrialMembership,
  action: PageAction,
  now: number,
): TrialMembership | undefined {
  const { plan, currentDays } = membershipSummary(row, now);
  if (!currentDays || row.term.start > now) return;
  const has = (id: number) => plan.ids.has(id);
  const data = row.activity ?? {};
  const ads = activeListings(row, now);
  const active = (id: string) => ads.some((ad) => ad.id === id && (ad.kind !== "job" || has(41)));
  const update = (patch: Activity) => ({ ...row, activity: { ...data, ...patch } });
  const articles = data.articles ?? [];
  const tickets = data.tickets ?? [];
  switch (action.type) {
    case "help": {
      const support = supportChange(data.support ?? { requests: [] }, action.event, has, now);
      return support ? update({ support }) : undefined;
    }
    case "view":
      if (action.id !== "profile" && !active(action.id)) return;
      return update({
        // Older profile views have no contact attribution.
        ...(action.id === "profile" && has(57) && { trackedVisits: (data.trackedVisits ?? 0) + 1 }),
        viewDays: addView(data.viewDays, action.id, now),
        views: { ...data.views, [action.id]: (data.views?.[action.id] ?? 0) + 1 },
      });
    case "click": {
      const channel = action.channel;
      const contactVisits = data.contactVisits ?? 0;
      return update({
        ...(channel
          ? { contacts: { ...data.contacts, [channel]: (data.contacts?.[channel] ?? 0) + 1 } }
          : { calls: (data.calls ?? 0) + 1 }),
        ...(has(57) && action.first && contactVisits < (data.trackedVisits ?? 0) && { contactVisits: contactVisits + 1 }),
      });
    }
    case "reveal":
      return update({ reveals: (data.reveals ?? 0) + 1 });
    case "follow":
      return update({ following: !data.following });
    case "article": {
      const item = action.item;
      if (!item.title.trim() || item.title.length > 120 || !item.body.trim() || item.body.length > 4000) return;
      if (articles.some((a) => a.id === item.id)) return;
      if (item.type === "campaign" ? !has(28) || !(Number(item.until) > now) : !has(39)) return;
      return update({ articles: [item, ...articles] });
    }
    case "remove":
      return update({ articles: articles.filter((a) => a.id !== action.id) });
    case "ticket": {
      const item = action.item;
      if (!item.text.trim() || item.text.length > 1000 || tickets.some((t) => t.id === item.id) || (item.ad && !active(item.ad))) return;
      if (item.kind === "price" && !has(32)) return;
      if (
        item.kind === "callback" &&
        (!has(33) ||
          item.consent !== true ||
          !businessPhoneNumber(item.phone ?? "") ||
          !(bakuTimestamp(item.when ?? "") > now))
      )
        return;
      // Only the inbox may add an answer or close a request.
      const { id, kind, text, ad, phone, when } = item;
      const request: Ticket = {
        id, kind, text, created: now,
        ...(ad && { ad }),
        ...(kind === "callback" && { phone, when, consent: true }),
      };
      return update({ tickets: [request, ...tickets] });
    }
    case "answer":
      if (!action.text.trim() || action.text.length > 1000 || !tickets.some((t) => t.id === action.id && !t.closed)) return;
      return update({
        tickets: tickets.map((t) =>
          t.id === action.id
            ? { ...t, answer: action.text.trim(), closed: action.close ? now : undefined }
            : t,
        ),
      });
    case "reply": {
      const target = data.reviews?.find((r) => r.user === action.user && r.text === action.review);
      const reply = action.text.trim();
      if (!has(23) || !target || !reply || reply.length > 800) return;
      return update({ reviews: data.reviews?.map((r) => r === target ? { ...r, reply } : r) });
    }
    case "review": {
      const item = action.item;
      if (
        !has(22) ||
        !Number.isSafeInteger(item.user) ||
        item.user <= 0 ||
        !item.text.trim() ||
        item.text.length > 700 ||
        !Number.isInteger(item.stars) ||
        item.stars < 1 ||
        item.stars > 5
      )
        return;
      const { user, stars, text } = item;
      return update({ reviews: [{ user, stars, text }, ...(data.reviews ?? []).filter((r) => r.user !== item.user)] });
    }
    case "prices": {
      const products = trialProducts(ads);
      if (
        !has(70) ||
        products.length !== action.previous.length ||
        products.length !== action.products.length
      )
        return;
      const prices = new Map<string, number>();
      for (const [i, p] of products.entries()) {
        const before = action.previous[i],
          after = action.products[i];
        if (
          p.sku !== before.sku ||
          p.price !== before.price ||
          p.title !== before.title ||
          p.sku !== after.sku ||
          p.title !== after.title ||
          prices.has(p.sku) ||
          !Number.isSafeInteger(after.price) ||
          after.price <= 0
        )
          return;
        prices.set(p.sku, after.price);
      }
      return {
        ...row,
        listings: row.listings?.map((ad) =>
          prices.has(sku(ad)) ? { ...ad, price: prices.get(sku(ad))! } : ad,
        ),
      };
    }
  }
}
