import { AXTAR_API_BASE_URL } from "@/features/axtar-api";
import { trustedOrigin } from "@/features/auth/server-session";
import { subdomainPattern } from "@/features/ownerships/create-fields";

export async function POST(request: Request) {
  if (!trustedOrigin(request)) return Response.json({ message: "Sorğu qəbul edilmədi." }, { status: 403 });
  const input = await request.json().catch(() => null);
  const subdomain = typeof input?.subdomain === "string" ? input.subdomain.trim().toLowerCase() : "";
  if (!subdomainPattern.test(subdomain)) {
    return Response.json({ message: "Subdomen 5–30 kiçik latın hərfi və rəqəmdən ibarət olmalıdır." }, { status: 422 });
  }
  try {
    const response = await fetch(new URL("ownerships/check-subdomain", AXTAR_API_BASE_URL), {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({ subdomain, ignore_id: null }),
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    const payload = await response.json();
    if (!response.ok || payload.success !== true || typeof payload.data?.error !== "string") {
      throw new Error("Invalid subdomain response");
    }
    return Response.json({ available: !payload.data.error.trim(), message: payload.data.error.trim() });
  } catch {
    return Response.json({ message: "Subdomen yoxlanmadı. Yenidən cəhd edin." }, { status: 502 });
  }
}
