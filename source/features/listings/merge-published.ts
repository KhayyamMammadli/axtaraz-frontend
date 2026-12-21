import type { Listing } from "./data";

// Merge dated frontend offers into a chronological feed without reordering API rows.
export function mergePublishedListings(rows: Listing[], additions: Listing[]) {
  if (!additions.length) return rows;
  const known = new Set(rows.map(item => item.slug));
  const result = [...rows];
  for (const item of additions) {
    if (known.has(item.slug)) continue;
    known.add(item.slug);
    const published = Date.parse(item.publishedAt ?? "");
    const index = result.findIndex(row => Date.parse(row.publishedAt ?? "") < published);
    if (index === -1) result.push(item);
    else result.splice(index, 0, item);
  }
  return result;
}
