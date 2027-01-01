import type { Listing } from "@/features/listings/data";
import { currentServices } from "@/features/listings/listing-services";

export const highlightTabs = ["vip", "urgent", "sale"] as const;
export type HighlightTab = typeof highlightTabs[number];

export function highlightGroups(items: Listing[], now: number) {
  const groups: Record<HighlightTab, Listing[]> = { vip: [], urgent: [], sale: [] };
  let next = Infinity;
  const seen = new Set<string>();
  for (const item of items) {
    if (item.inactive || seen.has(item.id)) continue;
    seen.add(item.id);
    const current = currentServices(item.services, item.level, now);
    next = Math.min(next, current.next);
    if (current.levels.includes("vip") || current.levels.includes("premium")) groups.vip.push(item);
    if (current.levels.includes("urgent")) groups.urgent.push(item);
    if (item.oldPrice && (item.campaignEnd == null || item.campaignEnd > now)) {
      groups.sale.push(item);
      next = Math.min(next, item.campaignEnd ?? Infinity);
    }
  }
  return { groups, next, tabs: highlightTabs.filter(tab => groups[tab].length) };
}

export function splitHighlights(items: Listing[], group: Listing[], limit: number) {
  const featured = group.slice(0, limit);
  const shown = new Set(featured.map(item => item.id));
  return { featured, remaining: items.filter(item => !shown.has(item.id)) };
}
