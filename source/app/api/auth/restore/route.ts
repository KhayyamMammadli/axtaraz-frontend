import { NextResponse } from "next/server";
import { trustedOrigin } from "@/features/auth/server-session";
import { parseCustomer } from "@/features/auth/types";
import { mobileNumberPattern } from "@/features/auth/phone";
import { authFailure, authHeaders, authRequest, setAuthSession } from "@/features/auth/upstream";

/** Restores the account the owner deleted within the last 14 days, then signs in */
export async function POST(request: Request) {
  if (!trustedOrigin(request)) return authFailure(403, "Sorğu qəbul edilmədi.");
  const body = await request.json().catch(() => null);
  if (typeof body?.mobile_number !== "string" || !mobileNumberPattern.test(body.mobile_number) ||
      typeof body.password !== "string" || !body.password || body.password.length > 1024) {
    return authFailure(422, "Mobil nömrə və şifrəni yoxlayın.");
  }
  try {
    const { response, payload } = await authRequest("restore", { mobile_number: body.mobile_number, password: body.password });
    if (!response.ok || payload?.success !== true) return authFailure(response.ok && !payload ? 502 : response.status, "Hesab bərpa edilmədi.", payload);
    const customer = parseCustomer(payload.data.customer);
    return setAuthSession(NextResponse.json({ success: true, customer }, { headers: authHeaders }), payload.data, body.remember === true);
  } catch {
    return authFailure(502, "Bərpa xidməti ilə əlaqə qurulmadı. Yenidən cəhd edin.");
  }
}
