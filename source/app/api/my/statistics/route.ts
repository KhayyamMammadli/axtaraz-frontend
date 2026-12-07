import { AXTAR_API_BASE_URL } from "@/features/axtar-api";
import { cookies } from "next/headers";
import { sessionCookie } from "@/features/auth/server-session";

const periods = ["7", "30", "90", "365"];

export async function GET(request: Request) {
  const headers = { "Cache-Control": "no-store" };
  const days = new URL(request.url).searchParams.get("days") || "30";
  if (!periods.includes(days)) return Response.json({ message: "Dövr düzgün deyil." }, { status: 400, headers });
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token) return Response.json({ message: "Hesabınıza daxil olun." }, { status: 401, headers });
  try {
    const response = await fetch(`${AXTAR_API_BASE_URL}my/statistics?${new URLSearchParams({ days })}`, { headers: { Accept: "application/json", Authorization: `Bearer ${token}` }, cache: "no-store", signal: AbortSignal.timeout(20000) });
    const payload = await response.json();
    if (!response.ok || payload.success === false) return Response.json({ message: typeof payload.message === "string" ? payload.message : "Statistika yüklənmədi." }, { status: [401, 403, 422, 429].includes(response.status) ? response.status : 502, headers });
    if (!payload.data?.summary || !Array.isArray(payload.data.timeline)) throw new Error("Invalid statistics response");
    return Response.json({ success: true, data: payload.data }, { headers });
  } catch {
    return Response.json({ message: "Statistika yüklənmədi. Yenidən cəhd edin." }, { status: 502, headers });
  }
}
