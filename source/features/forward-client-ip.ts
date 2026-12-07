import { headers } from "next/headers";
import { AXTAR_API_BASE_URL } from "@/features/axtar-api";
import { clientIp } from "@/features/client-ip";

/**
 * Every server-side call of this site to api.axtar.az / search.axtar.az is made for a visitor, but the backends only
 * see this server. Without the visitor ip all visitors would share one ip there: one rate limit for the whole site
 * (search 250/min, otp 6/min, new upload traces 30/min...), and an ip ban of one visitor would ban the site.
 *
 * So the global fetch gets the visitor ip (X-Forwarded-For + X-Real-IP) on calls to the backends, one place instead
 * of every route. Installed from instrumentation.ts before Next wraps fetch, so it never changes Next's cache keys.
 * Outside a request (build, background revalidation) headers() throws and the call goes unchanged.
 * The backends believe the header only from TRUSTED_PROXIES (their .env), see their bootstrap/app.php.
 */
const searchBase = (() => {
  const value = process.env.SEARCH_BASE_URL?.trim() || "https://search.axtar.az/";
  return value.endsWith("/") ? value : `${value}/`;
})();
const backends = [AXTAR_API_BASE_URL, searchBase];

function urlOf(input: RequestInfo | URL): string {
  return typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
}

async function visitorIp(): Promise<string | undefined> {
  try {
    return clientIp(await headers());
  } catch {
    return undefined; // not inside a request
  }
}

export function forwardClientIp(): void {
  const marker = Symbol.for("axtar.forwardClientIp");
  const scope = globalThis as typeof globalThis & { [key: symbol]: boolean };
  if (scope[marker]) return;
  scope[marker] = true;

  const original = globalThis.fetch;
  globalThis.fetch = async function fetchWithClientIp(input: RequestInfo | URL, init?: RequestInit) {
    const url = urlOf(input);
    if (!backends.some((base) => url.startsWith(base))) return original(input, init);
    const ip = await visitorIp();
    if (!ip) return original(input, init);
    const merged = new Headers(input instanceof Request ? input.headers : undefined);
    new Headers(init?.headers).forEach((value, key) => merged.set(key, value));
    merged.set("X-Forwarded-For", ip);
    merged.set("X-Real-IP", ip);
    return original(input, { ...init, headers: merged });
  } as typeof fetch;
}
