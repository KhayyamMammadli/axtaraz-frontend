import type { Subscription } from "./tracking";

export type SearchTarget = Pick<Subscription, "href" | "label">;
export type EditAction = "update" | "create";

export function editConflict(rows: Subscription[], source: Subscription, target: SearchTarget) {
  if (source.href === target.href) return "Filtrlərdən ən azı birini dəyişin.";
  if (rows.some(row => row.href === target.href)) return "Bu seçimlərlə artıq abunəliyiniz var.";
}

// Recheck the current storage contents before a write, including changes made in another tab.
export function saveEditedSearch(rows: Subscription[], source: Subscription, target: SearchTarget,
  action: EditAction, ids: string[], now: number) {
  const current = rows.find(row => row.id === source.id && row.href === source.href);
  if (!current || !source.id || (current.expiresAt !== undefined && current.expiresAt <= now)) return rows;
  if (editConflict(rows, current, target)) return rows;
  const known = [...new Set(ids)];
  const entry: Subscription = {
    ...target, since: now, frequency: current.frequency, expiresAt: current.expiresAt, known,
    paused: action === "update" && current.paused,
    unread: action === "update" ? current.unread.filter(id => known.includes(id)) : [],
  };
  // A replacement gets its own edit identity, so a stale Back entry cannot overwrite it.
  if (action === "create") return [entry, ...rows];
  return rows.map(row => row === current ? entry : row);
}
