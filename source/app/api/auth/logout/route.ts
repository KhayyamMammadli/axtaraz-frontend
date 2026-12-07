import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { sessionCookie, trustedOrigin } from "@/features/auth/server-session";
import { authFailure, authHeaders, authRequest, clearAuthSession } from "@/features/auth/upstream";

export async function POST(request: Request) {
  if (!trustedOrigin(request)) return authFailure(403, "Sorğu qəbul edilmədi.");
  const token = (await cookies()).get(sessionCookie)?.value;
  try {
    if (token) {
      const { response, payload } = await authRequest("logout", undefined, token);
      if (![401, 403, 204].includes(response.status) && (!response.ok || !payload || payload.success === false)) {
        return authFailure(response.ok && !payload ? 502 : response.status, "Çıxış mümkün olmadı. Yenidən cəhd edin.", payload);
      }
    }
    return clearAuthSession(NextResponse.json({ success: true }, { headers: authHeaders }));
  } catch {
    return authFailure(502, "Çıxış xidməti ilə əlaqə qurulmadı. Yenidən cəhd edin.");
  }
}
