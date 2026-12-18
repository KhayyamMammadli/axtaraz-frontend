import { favoriteLimit } from "./types";

// Namespaced IDs are development listings. Never convert them to public IDs
// or store their content / links. Resolve them against the current catalog.
export const localProductsKey = "axtar.local-products.v1";

export function localProductId(value: unknown): value is string {
  return process.env.NODE_ENV === "development" && typeof value === "string"
    && /^(?:sample-\d+-\d+|aveo-[a-z0-9_-]+)$/i.test(value);
}

export function readLocalProducts(): string[] {
  if (process.env.NODE_ENV !== "development") return [];
  try {
    const rows: unknown = JSON.parse(localStorage.getItem(localProductsKey) || "[]");
    return Array.isArray(rows) ? [...new Set(rows.filter(localProductId))].slice(0, favoriteLimit) : [];
  } catch {
    return [];
  }
}
