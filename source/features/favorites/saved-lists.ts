import { isFavoriteKind, type FavoriteKind } from "./types";

export type FavoriteChange = {kind: FavoriteKind; id: number; added: boolean};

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

export type CollectionItem = { kind: FavoriteKind; id: number; href: string; title: string; name: string };

export function collectionItems(raw: string): CollectionItem[] {
  try {
    const saved: unknown = JSON.parse(raw);
    if (!Array.isArray(saved)) return [];
    return saved.filter((entry): entry is CollectionItem =>
      entry && isFavoriteKind(entry.kind) && Number.isSafeInteger(entry.id) && entry.id>0 &&
      typeof entry.title==="string" && typeof entry.name==="string" && typeof entry.href==="string" &&
      /^\/(ad|post|posts|ownerships|own)\/[^\\\x00-\x1f]+$/.test(entry.href)
    ).slice(0,300);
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
