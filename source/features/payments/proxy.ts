import { AXTAR_API_BASE_URL } from "@/features/axtar-api";
import { cookies } from "next/headers";
import { sessionCookie, trustedOrigin } from "@/features/auth/server-session";

const headers = { "Cache-Control": "no-store" };

/**
 * Passes a payment / costs request of the signed customer to the API. The body is rebuilt from the allowed keys only:
 * no amount, price or period ever goes from the browser to the API (the API reads them from its database).
 */
export async function proxyMy(request: Request, path: string, options: { method: "GET" | "POST"; allowed?: string[]; fallback: string }) {
  if (options.method === "POST" && !trustedOrigin(request)) return Response.json({ message: "Sorğu qəbul edilmədi." }, { status: 403, headers });
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token) return Response.json({ message: "Davam etmək üçün hesabınıza daxil olun." }, { status: 401, headers });
  let body: string | undefined;
  if (options.method === "POST") {
    let input: Record<string, unknown> = {};
    try {
      const parsed: unknown = await request.json();
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) input = parsed as Record<string, unknown>;
    } catch { /* an empty body is fine (confirm) */ }
    body = JSON.stringify(Object.fromEntries((options.allowed ?? []).filter(key => input[key] !== undefined).map(key => [key, input[key]])));
  }
  try {
    const attempt = path === "my/payments" ? request.headers.get("Idempotency-Key") : null;
    const upstream = await fetch(`${AXTAR_API_BASE_URL}${path}`, {
      method: options.method,
      headers: { ...(attempt && /^[a-f0-9-]{36}$/i.test(attempt) ? { "Idempotency-Key": attempt } : {}),
        Accept: "application/json", Authorization: `Bearer ${token}`, ...(body ? { "Content-Type": "application/json" } : {}) },
      ...(body ? { body } : {}),
      cache: "no-store",
      signal: AbortSignal.timeout(20000),
    });
    const payload = await upstream.json();
    if (!upstream.ok || payload.success === false) {
      const status = [400, 401, 402, 403, 404, 409, 422, 429, 503].includes(upstream.status) ? upstream.status : 502;
      const errors = payload.errors && typeof payload.errors === "object" ? Object.values(payload.errors).flat().filter(item => typeof item === "string").join(" ") : "";
      return Response.json({ success: false, message: errors || (typeof payload.message === "string" ? payload.message : options.fallback), data: payload.data }, { status, headers });
    }
    return Response.json({ success: true, data: payload.data, message: payload.message }, { headers });
  } catch {
    return Response.json({ message: options.fallback }, { status: 502, headers });
  }
}

/** Public read-only list of the API (packages, service prices) */
export async function proxyPublic(path: string, fallback: string) {
  try {
    const upstream = await fetch(`${AXTAR_API_BASE_URL}${path}`, { headers: { Accept: "application/json" }, cache: "no-store", signal: AbortSignal.timeout(12000) });
    const payload = await upstream.json();
    if (!upstream.ok || payload.success === false || !Array.isArray(payload.data)) throw new Error("Invalid response");
    return Response.json({ success: true, data: payload.data }, { headers });
  } catch {
    return Response.json({ message: fallback }, { status: 502, headers });
  }
}

export const paymentFields = ["purpose", "product_id", "item_type_id", "item_type_ids", "ownership_id", "package_id", "days", "promo_code", "return_url"];
