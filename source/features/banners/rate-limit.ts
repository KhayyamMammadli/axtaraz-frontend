import { clientIp } from "@/features/client-ip";
import { trustedOrigin } from "@/features/auth/server-session";

/**
 * Small in-memory limit of the banner counters per visitor ip (the api cannot do it: it only sees this server).
 * A visitor over the limit is answered as usual, the count is just not sent on.
 */
const WINDOW_MS = 60_000;
const hits = new Map<string, { count: number; reset: number }>();

export function clientKey(request: Request): string {
  return clientIp(request.headers) || "unknown";
}

export function allow(key: string, limit: number): boolean {
  const now = Date.now();
  if (hits.size > 20_000) for (const [name, entry] of hits) if (entry.reset <= now) hits.delete(name);
  const entry = hits.get(key);
  if (!entry || entry.reset <= now) {
    hits.set(key, { count: 1, reset: now + WINDOW_MS });
    return true;
  }
  entry.count += 1;
  return entry.count <= limit;
}

/** Same rule as the other write routes of the site: only the pages of the site itself may call */
export function sameOrigin(request: Request): boolean {
  return trustedOrigin(request);
}
