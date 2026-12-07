import { cookies } from "next/headers";

/** Anonymous visitor id of the "Tövsiyə edilənlər" tab: a cookie of the site, never a login or personal data */
export const visitorCookie = "axtar_vid";

export async function readVisitor(): Promise<string | undefined> {
  const value = (await cookies()).get(visitorCookie)?.value;
  return value && /^[A-Za-z0-9_-]{8,64}$/.test(value) ? value : undefined;
}

/** The visitor of the request, created (and set on the response) when it is the first call; use in route handlers only */
export async function ensureVisitor(): Promise<string> {
  const existing = await readVisitor();
  if (existing) return existing;
  const id = crypto.randomUUID().replace(/-/g, "");
  (await cookies()).set(visitorCookie, id, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 365 });
  return id;
}
