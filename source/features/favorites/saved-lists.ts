import { isLocalGuideId } from "../posts/guide-ids";
import { localProductId } from "./local-products";
import { isFavoriteKind, validFavoriteId, type FavoriteIds, type FavoriteKind } from "./types";

export type FavoriteChange = {kind: FavoriteKind; id: number | string; added: boolean};

type Selection = { ids: FavoriteIds; localProducts: string[]; localPostIds: number[] };

export function hasFavorite(selection: Selection, kind: FavoriteKind, id: number | string) {
  if (typeof id === "string") return kind === "products" && selection.localProducts.includes(id);
  if (kind === "posts" && isLocalGuideId(id)) return selection.localPostIds.includes(id);
  return selection.ids[kind].includes(id);
}

export function favoriteTotal({ ids, localProducts, localPostIds }: Selection) {
  return ids.products.length + ids.ownerships.length + ids.posts.length + localProducts.length + localPostIds.length;
}

export function favoriteLocation(search: string) {
  const params = new URLSearchParams(search);
  const kind = params.get("kind");
  const page = Number(params.get("page"));
  return { kind: isFavoriteKind(kind) ? kind : "products" as const, page: Number.isSafeInteger(page) && page>0 ? page : 1 };
}

export function searchBookmark(link: string, origin: string) {
  try {
    const url = new URL(link, origin);
    if (url.origin !== origin || url.pathname!=="/full-search" || !url.search || url.searchParams.has("photo")) return null;
    return url.pathname + url.search;
  } catch { return null; }
}

export function savedLinks(raw: string, origin: string): string[] {
  try {
    const saved: unknown = JSON.parse(raw);
    if (!Array.isArray(saved)) return [];
    return [...new Set(saved.filter((item): item is string => typeof item === "string" && searchBookmark(item, origin)===item))].slice(0,30);
  } catch { return []; }
}

export type CollectionItem = { kind: FavoriteKind; id: number | string; href: string; title: string; name: string };

const savedRoutes: Record<FavoriteKind, RegExp> = {
  products: /^\/(?:ad|sample-ad)\//,
  ownerships: /^\/(?:own|ownerships)\//,
  posts: /^\/posts?\//,
};

// Both the tray and collections restore links from browser storage.
// Only accept a single detail slug in the route for this kind of favorite.
export function isSavedTarget(value: unknown): value is Omit<CollectionItem, "name"> {
  if (!value || typeof value !== "object") return false;
  const { kind, id, href, title } = value as Partial<CollectionItem>;
  if (!isFavoriteKind(kind) || typeof title !== "string" || typeof href !== "string") return false;
  const validId = validFavoriteId(id) || (kind === "posts" && isLocalGuideId(id)) ||
    (kind === "products" && localProductId(id));
  const route = savedRoutes[kind];
  if (!validId || !route.test(href) || /[\\\x00-\x1f]/.test(href)) return false;
  try {
    const slug = decodeURIComponent(href.split(/[?#]/, 1)[0].replace(route, ""));
    return !!slug.trim() && slug !== "." && slug !== ".." && !/[\/\\\x00-\x1f]/.test(slug);
  } catch { return false; }
}

export function collectionItems(raw: string): CollectionItem[] {
  try {
    const saved: unknown = JSON.parse(raw);
    if (!Array.isArray(saved)) return [];
    return saved.filter((entry): entry is CollectionItem =>
      typeof entry?.name === "string" && isSavedTarget(entry)
    ).slice(0, 300);
  } catch { return []; }
}

export const collectionKey=(owner?:number)=>"axtar.collections."+(owner??"guest");

export function saveCollection(items:CollectionItem[],owner?:number) {
  try {
    localStorage.setItem(collectionKey(owner),JSON.stringify(items));
    window.dispatchEvent(new Event("axtar-collections"));
    return true;
  } catch { return false; }
}
