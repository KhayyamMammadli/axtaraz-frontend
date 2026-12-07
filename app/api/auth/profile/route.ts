import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { AXTAR_API_BASE_URL } from "@/features/axtar-api";
import { getSessionCustomer, refreshDueCookie, sessionCookie, trustedOrigin } from "@/features/auth/server-session";
import { authFailure, authHeaders, clearAuthSession } from "@/features/auth/upstream";

/** Deletes the account (ads, businesses and posts are deactivated; restorable for 14 days) */
export async function DELETE(request: Request) {
  if (!trustedOrigin(request)) return authFailure(403, "Sorğu qəbul edilmədi.");
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token) return authFailure(401, "Hesabınıza daxil olun.");
  const body = await request.json().catch(() => null);
  if (body?.accept !== true || typeof body.password !== "string" || !body.password || body.password.length > 1024) {
    return authFailure(422, "Hesabın silinməsini təsdiq edin və şifrənizi daxil edin.");
  }
  try {
    const response = await fetch(new URL("profile", AXTAR_API_BASE_URL), {
      method: "DELETE",
      headers: { Accept: "application/json", "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ accept: true, password: body.password }),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(30000),
    });
    const payload = await response.json().catch(() => null);
    if (!response.ok || payload?.success !== true) return authFailure(response.ok && !payload ? 502 : response.status, "Hesab silinmədi. Yenidən cəhd edin.", payload);
    return clearAuthSession(NextResponse.json({ success: true, message: payload.message, restoreUntil: payload.data?.restore_until }, { headers: authHeaders }));
  } catch {
    return authFailure(502, "Hesab silinmədi. Yenidən cəhd edin.");
  }
}

export async function GET() {
  try {
    const store = await cookies();
    if (!store.get(sessionCookie)?.value) return NextResponse.json({ customer: null }, { headers: authHeaders });
    const customer = await getSessionCustomer();
    const refreshAt = Number(store.get(refreshDueCookie)?.value ?? 0);
    const refreshDue = !Number.isFinite(refreshAt) || Date.now() >= refreshAt;
    return NextResponse.json({ customer, refreshDue: refreshDue || !customer, refreshAt }, { status: customer ? 200 : 401, headers: authHeaders });
  } catch {
    return NextResponse.json({ message: "Profil məlumatları yüklənmədi." }, { status: 502, headers: authHeaders });
  }
}
