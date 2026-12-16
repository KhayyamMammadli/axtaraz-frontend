export const favoriteKinds = {
  products: { type: "product", prefix: "p", pageSize: 16 },
  ownerships: { type: "ownership", prefix: "o", pageSize: 20 },
  posts: { type: "post", prefix: "s", pageSize: 18 },
} as const;

export type FavoriteKind = keyof typeof favoriteKinds;
export type FavoriteIds = Record<FavoriteKind, number[]>;

export const emptyFavorites: FavoriteIds = { products: [], ownerships: [], posts: [] };

export function isFavoriteKind(value: unknown): value is FavoriteKind {
  return typeof value === "string" && Object.hasOwn(favoriteKinds, value);
}

export function validFavoriteId(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

export const favoriteLimit = 100;

export function legacyFavoriteIds(value: unknown) {
  return Array.isArray(value) ? [...new Set(value.filter(validFavoriteId))] : [];
}

export function normalizeFavoriteIds(value: unknown) {
  return legacyFavoriteIds(value).slice(-favoriteLimit);
}

export function pendingLegacyIds(current: readonly number[], original: readonly number[], confirmed: readonly number[]) {
  const migrated = new Set(original.filter(id => confirmed.includes(id)));
  return current.filter(id => !migrated.has(id));
}
