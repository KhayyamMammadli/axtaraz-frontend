import { AXTAR_API_BASE_URL } from "@/features/axtar-api";
import { readListingCache } from "@/features/listing-cache";
import type { Ownership } from "@/features/ownerships/api";
import type { BlogPost } from "@/features/posts/api";
import { type FeedPayload, type HomeFeed, toHomeFeed } from "./feed-api";

export type HomeData = { feed: HomeFeed | null; posts: BlogPost[]; ownerships: Ownership[] };

type HomePayload = { feed?: FeedPayload; posts?: unknown; ownerships?: unknown };

/**
 * Everything the home page shows (first premium feed page, blog cards, businesses of the carousel):
 * the `home` key of the Redis cache, or GET {api}/listings/home when it is missing (that call caches it again).
 * Flushed by api.axtar.az / panel-api.axtar.az on every change of an ad, a business, a post or a category.
 */
export async function getHomeData(): Promise<HomeData> {
  let payload = await readListingCache<HomePayload>("home");
  if (!payload) {
    try {
      const response = await fetch(`${AXTAR_API_BASE_URL}listings/home`, {
        headers: { Accept: "application/json" },
        cache: "no-store",
        signal: AbortSignal.timeout(12000),
      });
      const body = response.ok ? await response.json() : null;
      payload = body?.success === true ? body : null;
    } catch (error) {
      console.error("Could not load the Axtar.az home page:", error);
    }
  }

  let feed: HomeFeed | null = null;
  try {
    feed = payload?.feed ? await toHomeFeed(payload.feed) : null;
  } catch {
    feed = null;
  }

  return {
    feed,
    posts: Array.isArray(payload?.posts) ? (payload.posts as BlogPost[]).filter(post => post.status === undefined || post.status === "active") : [],
    ownerships: Array.isArray(payload?.ownerships) ? (payload.ownerships as Ownership[]) : [],
  };
}
