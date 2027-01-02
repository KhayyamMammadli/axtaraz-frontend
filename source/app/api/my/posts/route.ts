import { AXTAR_API_BASE_URL } from "@/features/axtar-api";
import { cookies } from "next/headers";
import { sessionCookie, trustedOrigin } from "@/features/auth/server-session";
import { ownerPosts } from "@/features/account/author-content";

export async function GET() {
  const headers = { "Cache-Control": "private, no-store" };
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token) return Response.json({ message: "Hesabınıza daxil olun." }, { status: 401, headers });
  try {
    const response = await fetch(`${AXTAR_API_BASE_URL}my/posts`, {
      headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
      cache: "no-store", signal: AbortSignal.timeout(12000),
    });
    if (response.status === 401 || response.status === 403) {
      return Response.json({ message: "Hesabınıza yenidən daxil olun." }, { status: response.status, headers });
    }
    const payload = await response.json();
    if (!response.ok || payload?.success !== true) throw new Error("Invalid post response");
    // ApiResponse omits data for an empty collection.
    return Response.json({ success: true, data: ownerPosts(payload.data ?? []) }, { headers });
  } catch {
    return Response.json({ message: "Bloqlar yüklənmədi." }, { status: 502, headers });
  }
}

export async function POST(request: Request) {
  const headers = { "Cache-Control": "no-store" };
  if (!trustedOrigin(request)) return Response.json({ message: "Sorğu qəbul edilmədi." }, { status: 403, headers });
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token) return Response.json({ message: "Bloq yaratmaq üçün hesabınıza daxil olun." }, { status: 401, headers });
  let input;
  try { input = await request.json(); } catch { return Response.json({ message: "Məlumatları yoxlayın." }, { status: 400, headers }); }
  if (!input || typeof input !== "object" || ["title", "description", "trace_id"].some(key => typeof input[key] !== "string" || !input[key].trim()) || typeof input.short_description !== "string" || (input.ownership_id !== null && (!Number.isInteger(input.ownership_id) || input.ownership_id < 1))) return Response.json({ message: "Başlıq, məzmun və yükləmə sessiyasını yoxlayın." }, { status: 422, headers });
  try {
    const response = await fetch(`${AXTAR_API_BASE_URL}my/posts`, { method: "POST", headers: { Accept: "application/json", "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ title: input.title.trim(), short_description: input.short_description.trim(), description: input.description.trim(), ownership_id: input.ownership_id, trace_id: input.trace_id, ...(Array.isArray(input.images) && input.images.length <= 40 && input.images.every((name: unknown) => typeof name === "string" && /^[A-Za-z0-9._/-]{1,300}$/.test(name)) ? { images: input.images } : {}) }), cache: "no-store", signal: AbortSignal.timeout(20000) });
    const payload = await response.json();
    if (!response.ok || payload.success === false) return Response.json({ success: false, message: typeof payload.message === "string" ? payload.message : "Bloq yaradılmadı.", errors: payload.errors }, { status: response.ok ? 422 : [400,401,403,409,422,429].includes(response.status) ? response.status : 502, headers });
    if (payload.success !== true || !Number.isInteger(payload.id)) throw new Error("Invalid post response");
    return Response.json({ success: true, id: payload.id, status: payload.status, message: payload.message }, { status: 201, headers });
  } catch { return Response.json({ message: "Bloq xidməti ilə əlaqə qurulmadı. Yenidən cəhd edin." }, { status: 502, headers }); }
}
