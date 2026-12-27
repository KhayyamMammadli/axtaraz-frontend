import { cookies } from "next/headers";
import { AXTAR_API_BASE_URL } from "@/features/axtar-api";
import { sessionCookie, trustedOrigin } from "@/features/auth/server-session";

/**
 * "Nömrəni göstər": POST /api/contact/session, /reveal and /event (phone opened / called) relay the browser's sealed / signed bodies to
 * api.axtar.az contacts/* untouched (the crypto runs between the browser and the api). The visitor ip goes in
 * X-Forwarded-For (features/forward-client-ip.ts), the browser's User-Agent identifies the device, the session
 * cookie the account (an account is counted instead of ip + device).
 */
export async function POST(request: Request, { params }: { params: Promise<{ action: string }> }) {
  const { action } = await params;
  if (!["session", "reveal", "event"].includes(action)) return Response.json({ success: false }, { status: 404 });
  if (!trustedOrigin(request)) return Response.json({ success: false, message: "Sorğu qəbul edilmədi." }, { status: 403 });
  const body = await request.text();
  if (body.length > 8000) return Response.json({ success: false, message: "Sorğu düzgün deyil." }, { status: 400 });
  const token = (await cookies()).get(sessionCookie)?.value;
  try {
    const response = await fetch(`${AXTAR_API_BASE_URL}contacts/${action}`, {
      method: "POST",
      cache: "no-store",
      redirect: "error",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "User-Agent": request.headers.get("user-agent")?.slice(0, 500) || "",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body || "{}",
      signal: AbortSignal.timeout(12000),
    });
    const payload = await response.json().catch(() => null);
    const status = [200, 401, 404, 422, 428].includes(response.status) ? response.status : 502;
    return Response.json(payload ?? { success: false }, { status, headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return Response.json({ success: false, message: "Nömrə yüklənmədi. Yenidən cəhd edin." }, { status: 502 });
  }
}
