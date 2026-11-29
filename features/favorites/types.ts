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

export function normalizeFavoriteIds(value: unknown) {
  return Array.isArray(value) ? [...new Set(value.filter(validFavoriteId))].slice(-100) : [];
}
