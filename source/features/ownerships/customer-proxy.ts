import { cookies } from "next/headers";
import { AXTAR_API_BASE_URL } from "@/features/axtar-api";
import { sessionCookie, trustedOrigin } from "@/features/auth/server-session";

const headers = { "Cache-Control": "no-store" };
const statuses = new Set([400, 401, 403, 404, 409, 422, 429]);

/** Passes a request of the signed customer to the API: the token stays on the server, the API checks the owner and the fields */
export async function customerProxy(request: Request, path: string) {
  const { method } = request;
  if (method !== "GET" && !trustedOrigin(request)) return Response.json({ message: "Sorğu qəbul edilmədi." }, { status: 403, headers });
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token) return Response.json({ message: "Hesabınıza daxil olun." }, { status: 401, headers });
  let body: string | undefined;
  if (method === "POST" || method === "PUT") {
    const input = await request.json().catch(() => null);
    if (!input || typeof input !== "object" || Array.isArray(input)) return Response.json({ message: "Məlumatları yoxlayın." }, { status: 400, headers });
    body = JSON.stringify(input);
  }
  try {
    const response = await fetch(new URL(path, AXTAR_API_BASE_URL), {
      method, body, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(method === "GET" ? 12000 : 30000),
      headers: { Accept: "application/json", Authorization: `Bearer ${token}`, ...(body ? { "Content-Type": "application/json" } : {}) },
    });
    const payload = await response.json().catch(() => null);
    if (response.ok && payload && payload.success !== false) return Response.json({ ...payload, success: true }, { headers });
    const errors = payload?.errors && typeof payload.errors === "object"
      ? [...new Set(Object.values(payload.errors).flat().filter((value): value is string => typeof value === "string" && Boolean(value.trim())))].join("\n")
      : "";
    return Response.json({ success: false, message: errors || payload?.message || "Sorğu tamamlanmadı. Yenidən cəhd edin." },
      { status: statuses.has(response.status) ? response.status : 502, headers });
  } catch {
    return Response.json({ success: false, message: "Serverlə əlaqə qurulmadı. Yenidən cəhd edin." }, { status: 502, headers });
  }
}
