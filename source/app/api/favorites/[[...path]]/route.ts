import { NextResponse, type NextRequest } from "next/server";
import { AXTAR_API_BASE_URL } from "@/features/axtar-api";
import { trustedOrigin } from "@/features/auth/server-session";
import { toListings } from "@/features/listings/api";
import { favoriteKinds, isFavoriteKind, normalizeFavoriteIds, validFavoriteId, type FavoriteIds } from "@/features/favorites/types";

const cookieName = "axtar_fav";
const headers = { "Cache-Control": "private, no-store" };
const kinds = Object.keys(favoriteKinds).filter(isFavoriteKind);

function readIds(request: NextRequest): FavoriteIds {
  const entries = (request.cookies.get(cookieName)?.value ?? "").split(",");
  const ids: FavoriteIds = { products: [], ownerships: [], posts: [] };
  for (const kind of kinds) {
    const prefix = favoriteKinds[kind].prefix;
    ids[kind] = normalizeFavoriteIds(entries.filter(entry => entry.startsWith(prefix)).map(entry => Number(entry.slice(1))));
  }
  return ids;
}

function serializeIds(ids: FavoriteIds) {
  return kinds.flatMap(kind => ids[kind].map(id => `${favoriteKinds[kind].prefix}${id}`)).join(",");
}

async function upstream(request: NextRequest, path: string, method = "GET", body?: object) {
  const stored = serializeIds(readIds(request));
  const response = await fetch(new URL(`my/favorites${path}`, AXTAR_API_BASE_URL), {
    method,
    headers: {
      Accept: "application/json",
      ...(stored ? { Cookie: `fav=${stored}` } : {}),
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(12000),
  });
  const payload = await response.json().catch(() => null);
  return { response, payload };
}

function failed(response: Response, payload: { message?: string } | null, fallback: string) {
  const status = [400, 401, 403, 404, 409, 422, 429].includes(response.status)
    ? response.status : response.ok && payload ? 422 : 502;
  return Response.json({ message: typeof payload?.message === "string" ? payload.message : fallback }, { status, headers });
}

type Context = { params: Promise<{ path?: string[] }> };

export async function GET(request: NextRequest, { params }: Context) {
  const path = (await params).path ?? [];
  if (path.length > 1 || (path.length && !isFavoriteKind(path[0]))) {
    return Response.json({ message: "Favorit kateqoriyası düzgün deyil." }, { status: 404, headers });
  }
  const kind = isFavoriteKind(path[0]) ? path[0] : undefined;
  const page = request.nextUrl.searchParams.get("page") ?? "1";
  if (kind && (!/^[1-9]\d*$/.test(page) || !validFavoriteId(Number(page)))) {
    return Response.json({ message: "Səhifə düzgün deyil." }, { status: 400, headers });
  }
  const fallback = "Favoritlər yüklənmədi. Yenidən cəhd edin.";
  try {
    const query = kind ? `/${kind}?page=${page}&per_page=${favoriteKinds[kind].pageSize}` : "";
    const { response, payload } = await upstream(request, query);
    if (!response.ok || payload?.success !== true) return failed(response, payload, fallback);
    if (!kind) {
      if (!kinds.every(key => Array.isArray(payload.data?.ids?.[key]))) throw new Error("Invalid favorite ids");
      const ids: FavoriteIds = { products: [], ownerships: [], posts: [] };
      for (const key of kinds) ids[key] = normalizeFavoriteIds(payload.data.ids[key]);
      return Response.json({ ids }, { headers });
    }
    if (!Array.isArray(payload.data) || !validFavoriteId(payload.meta?.last_page)) throw new Error("Invalid favorite page");
    const data = kind === "products"
      ? await toListings(payload.data.filter((item: { id?: number; id_slug?: string }) => validFavoriteId(item?.id) && typeof item.id_slug === "string"))
      : payload.data.filter((item: { id?: number; title?: string; slug?: string }) =>
          validFavoriteId(item?.id) && typeof item.title === "string" && (kind !== "posts" || typeof item.slug === "string"));
    return Response.json({ data, lastPage: payload.meta.last_page }, { headers });
  } catch {
    return Response.json({ message: fallback }, { status: 502, headers });
  }
}

async function mutate(request: NextRequest, { params }: Context) {
  if (!trustedOrigin(request)) return Response.json({ message: "Sorğu qəbul edilmədi." }, { status: 403, headers });
  const path = (await params).path ?? [];
  const removing = request.method === "DELETE";
  const body = removing ? null : await request.json().catch(() => null);
  const kind = kinds.find(key => favoriteKinds[key].type === (removing ? path[0] : body?.type));
  const id = removing && /^[1-9]\d*$/.test(path[1] ?? "") ? Number(path[1]) : body?.id;
  if (!kind || !validFavoriteId(id) || (removing ? path.length !== 2 : path.length !== 0)) {
    return Response.json({ message: "Favorit sorğusu düzgün deyil." }, { status: 400, headers });
  }

  const type = favoriteKinds[kind].type;
  const fallback = "Favorit yenilənmədi. Yenidən cəhd edin.";
  try {
    const { response, payload } = await upstream(request, removing ? `/${type}/${id}` : "", request.method, removing ? undefined : { type, id });
    if (!response.ok || payload?.success !== true) return failed(response, payload, fallback);
    if (payload.data?.type !== type || payload.data.id !== id || typeof payload.data.current !== "boolean" ||
        (removing ? payload.data.current : !Array.isArray(payload.data.ids))) {
      throw new Error("Invalid favorite mutation");
    }
    const ids = readIds(request);
    ids[kind] = removing ? ids[kind].filter(value => value !== id) : normalizeFavoriteIds(payload.data.ids);
    const outgoing = NextResponse.json({ ids }, { headers });
    outgoing.cookies.set(cookieName, serializeIds(ids), {
      path: "/api/favorites", httpOnly: true, sameSite: "lax",
      secure: request.nextUrl.protocol === "https:", maxAge: 365 * 24 * 60 * 60,
    });
    return outgoing;
  } catch {
    return Response.json({ message: fallback }, { status: 502, headers });
  }
}

export { mutate as POST, mutate as DELETE };
