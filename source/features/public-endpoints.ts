/**
 * Public addresses the BROWSER calls directly (XHR / WebSocket), so search, photo search and messages are visible in
 * the visitor's network tab and the load goes to those services, not to the Next.js server.
 *
 * Set at runtime: PUBLIC_API_URL, PUBLIC_SEARCH_URL, PUBLIC_VISION_URL (env of the Next.js server, written into <html data-*> by
 * app/layout.tsx). Without them: production addresses, or the local docker ports when the site is opened on localhost.
 */
export type PublicEndpoints = { api: string; search: string; vision: string };

const production: PublicEndpoints = { api: "https://api.axtar.az/", search: "https://search.axtar.az/", vision: "https://vision.axtar.az/" };
const local: PublicEndpoints = { api: "http://localhost:7073/", search: "http://localhost:7060/", vision: "http://localhost:7090/" };

const slash = (value: string) => value.endsWith("/") ? value : `${value}/`;

function validUrl(value: string | undefined) {
  const text = value?.trim();
  if (!text) return undefined;
  try {
    const url = new URL(text);
    return url.protocol === "https:" || url.protocol === "http:" ? slash(url.toString()) : undefined;
  } catch {
    return undefined;
  }
}

/** Server side: the values app/layout.tsx puts on <html> */
export function serverPublicEndpoints(): Partial<PublicEndpoints> {
  return {
    api: validUrl(process.env.PUBLIC_API_URL),
    search: validUrl(process.env.PUBLIC_SEARCH_URL),
    vision: validUrl(process.env.PUBLIC_VISION_URL),
  };
}

const isLocalHost = (host: string) => host === "localhost" || host === "127.0.0.1" || host === "[::1]" || host.endsWith(".localhost");

/** Browser side */
export function publicEndpoints(): PublicEndpoints {
  if (typeof document === "undefined") return production;
  const data = document.documentElement.dataset;
  const fallback = isLocalHost(window.location.hostname) ? local : production;
  return {
    api: validUrl(data.apiUrl) ?? fallback.api,
    search: validUrl(data.searchUrl) ?? fallback.search,
    vision: validUrl(data.visionUrl) ?? fallback.vision,
  };
}
