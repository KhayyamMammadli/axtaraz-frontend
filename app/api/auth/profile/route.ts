import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getSessionCustomer, refreshDueCookie, sessionCookie } from "@/features/auth/server-session";
import { authHeaders } from "@/features/auth/upstream";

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
