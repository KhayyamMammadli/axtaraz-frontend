import { activitySections, isSector, sectors, type Sector } from "./business-activity";
import { categoriesById, categorySector, sectorCatalog } from "./sector-catalog";
import { orderedSections } from "./create-fields";
import type { MenuItem, MenuSettings } from "./profile-menu";
import type { Listing } from "../listings/data";

export type Area = Sector | number;
export const sectorOf = (area: Area) => typeof area === "number" ? categorySector(area) : area;
// «Ümumi» is an internal bucket for listings, not a separate business activity.
export function activityId(id: number) {
  const entry = categoriesById.get(id);
  return entry?.[1] && entry[2] === "Ümumi" ? entry[1] : id;
}

export function areaTitle(area: Area) {
  if (typeof area !== "number") return sectors[area].title;
  if (area === 94) return sectors.education.title;
  const entry = categoriesById.get(activityId(area));
  if (!entry) return sectors.general.title;
  const [, parent, title] = entry;
  return parent && title === "Digər" ? categoriesById.get(parent)?.[2] + " · " + title : title;
}

export function cleanAreas(raw: unknown): Area[] {
  if (!Array.isArray(raw)) return [];
  const areas = new Set<Area>();
  for (const id of raw) {
    if (isSector(id)) areas.add(id);
    else if (typeof id === "number" && categoriesById.has(id)) areas.add(activityId(id));
  }
  if (areas.size > 1) areas.delete("general");
  return [...areas];
}

// A few real activities (e.g. business associations) have no dedicated listing category.
// Keep these searchable without asking the owner to choose a layout.
export const activityChoices: Area[] = [
  ...sectorCatalog.flatMap(([id]) => activityId(id) === id ? [id] : []),
  ...Object.keys(sectors).filter(isSector).filter(key =>
    key !== "general" && (key === "consulting" || !sectorCatalog.some(row => row[3] === key))),
];

// A legacy sector and its matching catalog choice can describe the same activity.
// Retain the original key so existing menu order and visibility still apply.
export function selectedChoice(current: Area[], area: Area) {
  return current.find(item => item === area ||
    (typeof item !== typeof area && sectorOf(item) === sectorOf(area) && areaTitle(item) === areaTitle(area)));
}

export function toggleArea(current: Area[], area: Area): Area[] {
  const existing = selectedChoice(current, area);
  if (existing !== undefined) return current.length === 1 ? current : current.filter(item => item !== existing);
  // The API keeps at most five
  return current.length >= 5 ? current : cleanAreas([...current, area]);
}

export function selectedAreas(settings: MenuSettings, suggested: Area) {
  return settings.areas?.length ? settings.areas : [settings.sector ?? suggested];
}

export function changeAreas(settings: MenuSettings, areas: Area[]): MenuSettings {
  const next = cleanAreas(areas);
  return { ...settings, areas: next, sector: next.length ? sectorOf(next[0]) : undefined };
}

export function suggestionFor(id?: number, title?: string): Area {
  const row = categoriesById.get(id ?? 0) ?? sectorCatalog.find(entry => !entry[1] && entry[2] === title);
  return row ? activityId(row[0]) : "general";
}

// Specific selections win over the parent, then the corresponding business template.
// Unclassified listings remain available through the full inventory.
export function listingArea(areas: Area[], id: number): Area | undefined {
  if (areas.length === 1) return areas[0];
  if (areas.includes(id)) return id;
  const parent = categoriesById.get(id)?.[1];
  if (parent && areas.includes(parent)) return parent;
  const sector = categorySector(id);
  return areas.find(area => area === sector);
}

export function buildActivities(areas: Area[], listings: Listing[], options: Parameters<typeof activitySections>[1] & { courses?: Record<number, unknown> }, editing = false) {
  const items = new Map<string, MenuItem>();
  const catalogs = new Map<string, { field: Sector; cards: Listing[] }>();
  const grouped = new Map<Area, Listing[]>();
  const training = areas.find(area => sectorOf(area) === "education");
  const membership = options.birlik && areas.includes("association");
  let needsInventory = false;
  for (const listing of listings) {
    if (membership && listing.id.startsWith("birlik-uzvluk-paketi-")) continue;
    const area = training && options.courses?.[Number(listing.id)]
      ? training : listingArea(areas, Number(listing.categoryId));
    if (area === undefined || (membership && area === "association")) needsInventory = true;
    if (area === undefined) continue;
    if (!grouped.has(area)) grouped.set(area, []);
    grouped.get(area)!.push(listing);
  }
  for (const [index, area] of areas.entries()) {
    const field = sectorOf(area);
    const cards = grouped.get(area) ?? [];
    const config = { ...options, team: options.team && !index, groups: editing || options.groups, catalog: editing || cards.length > 0 };
    for (const item of activitySections(field, config)) {
      if (item.id !== "catalog") {
        if (!items.has(item.id)) items.set(item.id, item);
        continue;
      }
      const id = areas.length === 1 ? "catalog" : "catalog-" + area;
      const name = typeof area === "number" && field !== "education" && (areas.length > 1 || categoriesById.get(area)?.[1]) ? areaTitle(area) : item.label;
      const parent = typeof area === "number" && categoriesById.get(area)?.[1];
      const context = parent ? areaTitle(parent) : sectors[field].title;
      const label = [...items.values()].some(row => row.label === name) ? name + " · " + context : name;
      items.set(id, { id, label });
      catalogs.set(id, { field, cards });
    }
  }
  return { items: [...items.values()], catalogs, needsInventory: needsInventory || catalogs.size > 1 };
}

// Both the field summary and the menu editor must use the same activity rules.
export function activityMenu(areas: Area[], links: string[], birlik: boolean) {
  const items = buildActivities(areas, [], {
    catalog: true, groups: true, trainers: true, team: links.includes("about"), birlik,
  }, true).items;
  // Other associations can plan events too, but never inherit Birlik’s public content.
  if (!birlik && areas.includes("association")) items.push({ id: "events", label: "Tədbirlər" });
  const sections = orderedSections(items);
  // The listing toggle controls catalogs, not independent sections such as membership and events.
  if (!links.includes("products")) return sections.filter(item => item.id !== "catalog" && !item.id.startsWith("catalog-"));
  return areas.length > 1 || areas.includes("general") ? [{ id: "inventory", label: "Elanlar" }, ...sections] : sections;
}
