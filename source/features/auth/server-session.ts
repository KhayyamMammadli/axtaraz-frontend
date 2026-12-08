import { AXTAR_API_BASE_URL } from "@/features/axtar-api";
import { cookies } from "next/headers";
import { parseCustomer } from "./types";

export const sessionCookie = "axtar_session";
export const refreshDueCookie = "axtar_session_refresh_due";
export const rememberedSessionCookie = "axtar_session_remember";
export const cookieOptions = { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, path: "/" };
/**
 * Only the pages of the site itself may call the write routes.
 * Behind Cloudflare/nginx the server sees request.url as the container address (http://0.0.0.0:3000),
 * so the browser's Origin is compared with the host the browser actually asked for (X-Forwarded-Host / Host).
 */
export function trustedOrigin(request: Request) {
  if (request.headers.get("sec-fetch-site") === "cross-site") return false;
  const origin = request.headers.get("origin");
  if (!origin) return true;
  let originHost: string;
  try { originHost = new URL(origin).host.toLowerCase(); } catch { return false; }
  const hosts = [
    request.headers.get("x-forwarded-host")?.split(",")[0]?.trim(),
    request.headers.get("host"),
    new URL(request.url).host,
  ].filter(Boolean).map(host => host!.toLowerCase());
  return hosts.includes(originHost);
}
export async function getSessionCustomer() {
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token) return null;
  const response = await fetch(`${AXTAR_API_BASE_URL}profile`, { headers: { Accept: "application/json", Authorization: `Bearer ${token}` }, cache: "no-store", signal: AbortSignal.timeout(12000) });
  if (response.status === 401 || response.status === 403) return null;
  if (!response.ok) throw new Error("Profil məlumatları yüklənmədi.");
  const payload = await response.json();
  if (payload.success === false) throw new Error("Profil məlumatları yüklənmədi.");
  return parseCustomer(payload.data?.customer || payload.data || payload);
}
