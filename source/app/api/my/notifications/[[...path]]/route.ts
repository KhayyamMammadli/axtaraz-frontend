import { AXTAR_API_BASE_URL } from "@/features/axtar-api";
import { cookies } from "next/headers";
import { sessionCookie, trustedOrigin } from "@/features/auth/server-session";
import { failureBody, failureStatus } from "@/features/realtime/proxy-failure";

/**
 * One-way system notifications of the signed customer (api my/notifications):
 * GET unread-count | senders | senders/{sender}?page=   POST seen {ids?: number[]}
 */
async function handle(request: Request, { params }: { params: Promise<{ path?: string[] }> }) {
  const path = (await params).path?.join("/") || "";
  const method = request.method;
  const allowed = method === "GET" ? /^(unread-count|senders|senders\/[1-9]\d*)$/.test(path) : method === "POST" && path === "seen";
  const headers = { "Cache-Control": "no-store" };
  if (!allowed) return Response.json({ message: "Sorğu düzgün deyil." }, { status: 404, headers });
  if (method !== "GET" && !trustedOrigin(request)) return Response.json({ message: "Sorğu qəbul edilmədi." }, { status: 403, headers });
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token) return Response.json({ message: "Bildirişlərə baxmaq üçün hesabınıza daxil olun." }, { status: 401, headers });

  let body: string | undefined;
  if (method === "POST") {
    let input;
    try { input = await request.json(); } catch { return Response.json({ message: "Məlumatları yoxlayın." }, { status: 400, headers }); }
    if (!input || typeof input !== "object") return Response.json({ message: "Məlumatları yoxlayın." }, { status: 400, headers });
    const ids: unknown = input.ids;
    if (ids !== undefined && (!Array.isArray(ids) || ids.length > 500 || ids.some(id => !Number.isSafeInteger(id) || id < 1))) {
      return Response.json({ message: "Bildirişləri yoxlayın." }, { status: 422, headers });
    }
    // Without ids every notification of the customer is marked as seen
    body = JSON.stringify(ids === undefined ? {} : { ids });
  }

  const url = new URL(`${AXTAR_API_BASE_URL}my/notifications/${path}`);
  const page = new URL(request.url).searchParams.get("page");
  if (page !== null) {
    if (!/^[1-9]\d{0,8}$/.test(page)) return Response.json({ message: "Səhifə düzgün deyil." }, { status: 400, headers });
    url.searchParams.set("page", page);
  }

  try {
    const upstream = await fetch(url, {
      method,
      headers: { Accept: "application/json", Authorization: `Bearer ${token}`, ...(body ? { "Content-Type": "application/json" } : {}) },
      body,
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(20000),
    });
    if (upstream.status === 204) return new Response(null, { status: 204, headers });
    const payload = await upstream.json();
    if (!upstream.ok || payload.success === false) {
      return Response.json(failureBody(payload, upstream.status, "Bildiriş xidməti hazırda sorğunu tamamlaya bilmir."), { status: failureStatus(upstream), headers });
    }
    return Response.json(payload, { status: 200, headers });
  } catch {
    return Response.json({ message: "Bildiriş xidməti ilə əlaqə qurulmadı." }, { status: 502, headers });
  }
}

export { handle as GET, handle as POST };
