import Redis from "ioredis";

/**
 * Server only (route handlers, server components). Read side of the Redis cache of the site lists (home page, feed tabs, category tree).
 * api.axtar.az (Modules/Listing/Support/ListingCache) writes the keys, it and panel-api.axtar.az flush them by
 * incrementing the version key on every change of an ad, a business, a post or a category.
 * The constants MUST stay equal to the PHP ones. A missing key or a Redis failure returns null: the caller then
 * asks api.axtar.az, which builds the value and caches it.
 */
const VERSION_KEY = "axtar:listings:version";
const KEY_PREFIX = "axtar:listings:cache:";

const globalCache = globalThis as unknown as { listingRedis?: Redis | null };

function client(): Redis | null {
  if (globalCache.listingRedis !== undefined) return globalCache.listingRedis;
  const host = process.env.REDIS_HOST?.trim();
  if (!host) return (globalCache.listingRedis = null);
  const redis = new Redis({
    host,
    port: Number(process.env.REDIS_PORT) || 6379,
    password: process.env.REDIS_PASSWORD || undefined,
    db: Number(process.env.LISTINGS_REDIS_DB ?? 7) || 0,
    connectTimeout: 1000,
    commandTimeout: 500,
    maxRetriesPerRequest: 1,
    // No queue while disconnected: a request never waits for Redis, it falls back to the API at once
    enableOfflineQueue: false,
  });
  redis.on("error", () => undefined);
  return (globalCache.listingRedis = redis);
}

/** The cached value of `name` (e.g. "home", "catalog", "feed:premium:25:1") or null */
export async function readListingCache<T>(name: string): Promise<T | null> {
  const redis = client();
  if (!redis || redis.status !== "ready") return null;
  try {
    const version = Number(await redis.get(VERSION_KEY)) || 0;
    const value = await redis.get(`${KEY_PREFIX}${version}:${name}`);
    return value ? (JSON.parse(value) as T) : null;
  } catch {
    return null;
  }
}
