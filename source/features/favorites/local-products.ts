import { favoriteLimit } from "./types";

// Namespaced IDs belong to frontend listings. Never convert them to public IDs
// or store their content / links. Resolve them against the current catalog.
export const localProductsKey = "axtar.local-products.v1";

export function localProductId(value: unknown): value is string {
  return typeof value === "string" && (
    /^birlik-uzvluk-paketi-[1-4]$/.test(value) ||
    (process.env.NODE_ENV === "development" && /^sample-\d+-\d+$/i.test(value))
  );
}

export function readLocalProducts(): string[] {
  try {
    const rows: unknown = JSON.parse(localStorage.getItem(localProductsKey) || "[]");
    return Array.isArray(rows) ? [...new Set(rows.filter(localProductId))].slice(0, favoriteLimit) : [];
  } catch {
    return [];
  }
}
