import { readWorks, type Work } from "./sector-portfolio";
import { activityId, cleanAreas, type Area } from "./sector-selection";
import { isSector, type Sector } from "./business-activity";

export type MenuItem = { id: string; label: string; count?: number };
export type MenuSettings = { order: string[]; hidden: string[]; sector?: Sector; areas?: Area[]; works?: Work[]; picks?: string[] };

export const defaultMenu: MenuSettings = { order: [], hidden: [] };

// The server decides which sections are available. Browser preferences can only
// reorder or hide those sections, never grant access to another section.
function normalizeCatalogKeys(keys: string[], areas: Area[]) {
  return [...new Set(keys.map(key => {
    const match = /^catalog-(\d+)$/.exec(key);
    if (!match) return key;
    const id = Number(match[1]);
    const primary = activityId(id);
    if (primary === id || !areas.includes(primary)) return key;
    return areas.length === 1 ? "catalog" : "catalog-" + primary;
  }))];
}

export function readMenu(raw: string | null): MenuSettings {
  if (!raw) return defaultMenu;
  try {
    const value = JSON.parse(raw);
    const ids = (field: unknown) => Array.isArray(field) && field.every(id => typeof id === "string");
    const areas = cleanAreas(value?.areas);
    if (ids(value?.order) && ids(value?.hidden)) return {
      ...(Array.isArray(value.works) ? { works: readWorks(value.works) } : {}),
      ...(areas.length ? { areas } : {}),
      ...(ids(value.picks) ? { picks: [...new Set<string>(value.picks)] } : {}),
      order: normalizeCatalogKeys(value.order, areas), hidden: normalizeCatalogKeys(value.hidden, areas), ...(isSector(value.sector) ? { sector: value.sector } : {}),
    };
  } catch {
    // An old or damaged preference should not prevent a profile from loading.
  }
  return defaultMenu;
}

export function arrangeMenu<T extends { id: string }>(available: T[], settings: MenuSettings, editing = false) {
  const rank = (id: string) => {
    if (id === "home") return -1;
    const index = settings.order.indexOf(id);
    return index < 0 ? settings.order.length : index;
  };
  return available.filter(({ id }) => editing || id === "home" || !settings.hidden.includes(id))
    .sort((a, b) => rank(a.id) - rank(b.id));
}

export function moveSection(settings: MenuSettings, available: MenuItem[], id: string, delta: -1 | 1) {
  const order = arrangeMenu(available, settings, true).map(item => item.id);
  const index = order.indexOf(id);
  const next = index + delta;
  if (index < 0 || id === "home" || next < 0 || next >= order.length || order[next] === "home") return settings;
  [order[index], order[next]] = [order[next], order[index]];
  // Keep preferences for temporarily unavailable sections, e.g. expired campaigns.
  const current = new Set(order);
  return { ...settings, order: [...order, ...settings.order.filter(key => !current.has(key))] };
}

export function toggleSection(settings: MenuSettings, id: string) {
  if (id === "home") return settings;
  const hidden = new Set(settings.hidden);
  if (!hidden.delete(id)) hidden.add(id);
  return { ...settings, hidden: [...hidden] };
}

export function menuKey(businessId: number, ownerId: number | undefined, preview: boolean) {
  if (!Number.isSafeInteger(businessId) || businessId <= 0) return;
  if (!preview && (!ownerId || !Number.isSafeInteger(ownerId) || ownerId < 0)) return;
  return `axtar:profile-menu:v1:${preview ? "example" : ownerId}:${businessId}`;
}
