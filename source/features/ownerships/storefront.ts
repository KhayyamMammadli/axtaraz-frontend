import type { Listing } from "@/features/listings/data";
import type { CourseGroup } from "./course-groups";
import { arrangeMenu, type MenuSettings } from "./profile-menu";

export const maxFeatured = 4;

export function storefrontDefaults(association: boolean, previouslyHidden: boolean): MenuSettings {
  return { order: [], hidden: association || previouslyHidden ? ["featured"] : [] };
}

// Keep the short introduction independent from the full, formatted About page.
export function introduction(value?: string) {
  const text = value?.trim().split(/\n\s*\n/)[0].replace(/\s+/g, " ") ?? "";
  const excerpt = text.split(/(?<=[.!?])\s+(?=[\p{Lu}\d])/u).slice(0, 2).join(" ");
  return excerpt.length > 270 ? excerpt.slice(0, 268).replace(/\s+\S*$/, "") + "…" : excerpt;
}

export function storefrontListings(catalog: Listing[], discounts: Listing[], groups: CourseGroup[], settings: MenuSettings, published?: number[]) {
  const byId = new Map(catalog.map(item => [item.id, item]));
  const selected = [...new Set(settings.picks ?? published?.map(String))].flatMap(id => byId.get(id) ?? []).slice(0, maxFeatured);
  const discountIds = new Set(discounts.map(item => item.id));
  const scheduled = new Set(groups.map(group => String(group.id)));
  // Prefer priced offers; avoid repeating a group or a campaign when possible.
  const priority = (item: Listing) => Number(!item.price.trim()) * 2 +
    Number(discountIds.has(item.id) || scheduled.has(item.id));
  const featured = selected.length ? selected :
    [...catalog].sort((a, b) => priority(a) - priority(b)).slice(0, maxFeatured);
  const shown = new Set(settings.hidden.includes("featured") ? [] : featured.map(item => item.id));
  return { featured, discounts: discounts.filter(item => !shown.has(item.id)).slice(0, maxFeatured) };
}

export function storefrontSections(data: {
  intro: boolean; featured: boolean; education: boolean; membership: boolean; groups: boolean;
  discounts: boolean; portfolio: boolean; reviews: boolean; contact: boolean; gallery: boolean; posts: boolean;
}, settings: MenuSettings, extra: { id: string; label: string }[] = []) {
  const row = (id: string) => extra.filter(item => item.id === id).map(item => ({ ...item, available: true }));
  const sections = [
    { id: "intro", label: "Qısa təqdimat", available: data.intro },
    { id: "benefits", label: "Üzvlüyün üstünlükləri", available: data.membership },
    { id: "featured", label: data.education ? "Önə çıxan təlimlər" : "Önə çıxan elanlar", available: data.featured },
    { id: "upcoming", label: "Yaxın qruplar", available: data.groups },
    { id: "discounts", label: "Kampaniyalar", available: data.discounts },
    { id: "portfolio", label: data.membership ? "Tərəfdaşlar" : "Portfolio", available: data.portfolio },
    { id: "gallery", label: "Qalereya", available: data.gallery },
    ...row("videos"), ...row("partners"),
    { id: "ratings", label: "Müştəri rəyləri", available: data.reviews },
    { id: "posts", label: "Son bloqlar", available: data.posts },
    ...row("faq"), ...row("branches"),
    { id: "contact", label: "Əlaqə", available: data.contact },
  ].filter(item => item.available);
  return { available: sections, visible: arrangeMenu(sections, settings) };
}
