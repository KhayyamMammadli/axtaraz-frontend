// A browser-only demonstration, not a source of company authorization.
export const registryKey = "axtar:demo:aveo-academy:cards:v1";
export type DemoCard = { id: string; name: string; role: string; scans: number; disabled: boolean };
export type CardAction =
  | { type: "register"; id: string; name: string; role: string }
  | { type: "scan" | "disable"; id: string };

const validId = (id: string) => /^[a-f0-9]{32}$/.test(id);

export function newCardId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("");
}

export function arrivalId(query: Pick<URLSearchParams, "getAll">) {
  const ids = query.getAll("card");
  return ids.length === 1 && validId(ids[0]) ? ids[0] : null;
}

export function readCards(raw: string | null): DemoCard[] | null {
  if (raw === null) return [];
  try {
    const rows: unknown = JSON.parse(raw);
    if (!Array.isArray(rows)) return null;
    const cards = new Map<string, DemoCard>();
    for (const row of rows) {
      if (!row || typeof row.id !== "string" || !validId(row.id) || cards.has(row.id)
        || typeof row.name !== "string" || !row.name.trim() || row.name.length > 64
        || typeof row.role !== "string" || row.role.length > 64
        || !Number.isSafeInteger(row.scans) || row.scans < 0 || typeof row.disabled !== "boolean") return null;
      const { id, name, role, scans, disabled } = row;
      cards.set(id, { id, name, role, scans, disabled });
    }
    return [...cards.values()];
  } catch {
    return null;
  }
}

export function updateCards(cards: DemoCard[], action: CardAction): DemoCard[] | null {
  if (!validId(action.id)) return null;
  const existing = cards.find(card => card.id === action.id);
  if (existing?.disabled) return null;
  if (action.type === "register") {
    const name = action.name.trim();
    const role = action.role.trim();
    if (!name || name.length > 64 || role.length > 64) return null;
    // A second export of this card must never reassign the same printed QR to a different person.
    if (existing) return existing.name === name && existing.role === role ? cards : null;
    return [{ id: action.id, name, role, scans: 0, disabled: false }, ...cards];
  }
  if (!existing) return null;
  const changed = action.type === "disable"
    ? { ...existing, disabled: true }
    : { ...existing, scans: Math.min(Number.MAX_SAFE_INTEGER, existing.scans + 1) };
  return cards.map(card => card.id === action.id ? changed : card);
}
