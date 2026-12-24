import type { Ownership } from "./api";
import { defaultSector, type Sector } from "./business-activity";
import { isAcademy, teduId } from "./business-cards";
import { isBirlik } from "./business-contact";
import type { MenuSettings } from "./profile-menu";
import { categoriesById } from "./sector-catalog";
import { areaTitle, changeAreas, cleanAreas, sectorOf, suggestionFor, type Area } from "./sector-selection";

// The creation API accepts a single top-level listing category. Some activities
// (e.g. business associations) have no standalone listing category.
const roots: Record<Exclude<Sector, "general">, number> = {
  education: 4, association: 4, retail: 12, dining: 26, clinic: 4, salon: 16,
  realty: 3, construction: 10, auto: 1, travel: 4, hotel: 4, consulting: 4,
  legal: 4, wholesale: 4, services: 4, carService: 4, parts: 14, rental: 4,
  logistics: 4, it: 4, marketing: 4, accounting: 4, insurance: 4, agriculture: 4,
  jobs: 18, sport: 28, photography: 4, vet: 4, events: 4, repair: 4, ngo: 4,
  lost: 20, pets: 22,
};

export function primaryCategory(area?: Area) {
  if (!area || area === "general") return;
  if (typeof area === "string") return roots[area];
  const entry = categoriesById.get(area);
  if (entry) return entry[1] || entry[0];
}

// Public cards and search must never read another account's local draft.
export function publishedAreas(business: Ownership): Area[] {
  const explicit = cleanAreas(business.activity_areas);
  if (explicit.length) return explicit;
  if (isAcademy(business)) return ["education", "consulting"];
  if (business.id === teduId && business.subdomain === "teduaz") return ["education"];
  if (isBirlik(business)) return ["association"];
  return [];
}

export function initialAreas(business: Ownership, settings: MenuSettings, legacyCategory?: string) {
  if (settings.areas?.length) return settings;
  if (settings.sector && settings.sector !== "general") return changeAreas(settings, [settings.sector]);
  const legacy = suggestionFor(Number(legacyCategory));
  if (legacy !== "general") return changeAreas(settings, [legacy]);
  const published = publishedAreas(business);
  if (published.length) return changeAreas(settings, published);
  const category = suggestionFor(business.category?.id ?? business.category_id ?? undefined, business.category?.title);
  const known = defaultSector(business);
  const primary = known !== "general" && known !== sectorOf(category) ? known : category;
  return primary === "general" ? settings : changeAreas(settings, [primary]);
}

export function activityLabels(areas: Area[]) {
  const names = new Set<string>();
  for (const area of areas) {
    names.add(areaTitle(area));
    const parent = primaryCategory(area);
    if (parent) names.add(areaTitle(parent));
  }
  return [...names];
}
