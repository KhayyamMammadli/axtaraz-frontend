import type { Ownership } from "./api";
import { businessPublicHref } from "./business-address";
import type { SectionKey } from "./page-api";
import type { SectionRow } from "./section-list";
import { readMenu, type MenuSettings } from "./profile-menu";

type SavedMenu = { order: string[]; hidden: string[]; picks?: string[] } | null;
export type RatingSummary = { visible: boolean; threshold: number; average: number | null; count: number | null; stars: Record<string, number> | null };
export type PublicReview = { id: number; stars: number; text: string; author_name: string | null; published_at: string | null; reply: string | null; replied_at: string | null };
/** `page` of ownerships/{id}: only what the running package shows */
export type BusinessPage = {
  features: string[];
  sections: Record<SectionKey, SectionRow[]>;
  menu: SavedMenu; home: SavedMenu;
  activity_areas: (string | number)[];
  delivery_available: boolean; credit_available: boolean;
  reviews_enabled: boolean;
  rating_summary: RatingSummary | null;
  reviews: PublicReview[];
  profile_views: number; products_views_sum: number;
};

/** Menu and home page settings of the API in the shape of the profile. Wrong or empty ones are the defaults. */
export function settingsFrom(page?: { menu?: SavedMenu; home?: SavedMenu; areas?: (string | number)[] | null; activity_areas?: (string | number)[] } | null)
  : { menu: MenuSettings; home?: MenuSettings } {
  const areas = (page?.areas ?? page?.activity_areas ?? []).map(value => /^\d+$/.test(String(value)) ? Number(value) : value);
  const read = (value: object) => readMenu(JSON.stringify({ order: [], hidden: [], ...value }));
  return {
    menu: read({ ...page?.menu, areas }),
    home: page?.home ? read(page.home) : undefined,
  };
}

/** The public profile with the sections, reviews and views of the page put where the profile reads them */
export function withPage(business: Ownership): Ownership {
  const page = business.page;
  if (!page) return business;
  const id = business.id;
  return {
    ...business,
    activity_areas: settingsFrom(page).menu.areas ?? [],
    delivery_available: page.delivery_available, credit_available: page.credit_available,
    profile_views: page.profile_views, products_views_sum: page.products_views_sum,
    public_team: (page.sections.team ?? []).map((row, index) => ({
      id: index + 1, ownership_id: id, status: "published", consent: true,
      name: row.title, role: row.detail, bio: row.note, photo_url: row.image_min || row.image_url,
    })),
    rating_summary: page.rating_summary?.visible && page.rating_summary.average != null && page.rating_summary.count
      ? { average: page.rating_summary.average, count: page.rating_summary.count, verified_only: true } : null,
    reviews: page.reviews.map(review => ({
      id: review.id, ownership_id: id, verified: true, status: "published", stars: review.stars, text: review.text,
      author_name: review.author_name ?? undefined, author_public: true, published_at: review.published_at ?? undefined,
      business_response: review.reply ? { ownership_id: id, review_id: review.id, status: "published", text: review.reply, published_at: review.replied_at ?? undefined } : null,
    })),
  };
}

export function publicHrefOfOwner(business: Ownership) {
  return business.status === "active" && business.slug ? businessPublicHref(business) : "/account/businesses";
}
