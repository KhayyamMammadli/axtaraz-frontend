import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { mobileNumberPattern } from "@/features/auth/phone";
import { rememberedSessionCookie, sessionCookie, trustedOrigin } from "@/features/auth/server-session";
import { authFailure, authHeaders, authRequest, clearAuthSession, otpPublicData, setAuthSession } from "@/features/auth/upstream";
import { resumeListingSession } from "@/features/auth/listing-recovery";
import { parseCustomer } from "@/features/auth/types";
import { resetPasswordError } from "@/features/auth/reset-password-validation";

const actions = ["otp/send", "otp/verify", "forgot-password", "reset-password", "refresh"];

export async function POST(request: Request, { params }: { params: Promise<{ action: string[] }> }) {
  if (!trustedOrigin(request)) return authFailure(403, "Sorğu qəbul edilmədi.");
  const action = (await params).action.join("/");
  if (!actions.includes(action)) return authFailure(404, "Sorğu tapılmadı.");

  const cookieStore = await cookies();
  const refreshing = action === "refresh";
  const token = refreshing ? cookieStore.get(sessionCookie)?.value : undefined;
  if (refreshing && !token) return authFailure(401, "Hesabınıza daxil olun.");
  const body = refreshing ? null : await request.json().catch(() => null);
  const mobile_number = body?.mobile_number;
  if (!refreshing && (typeof mobile_number !== "string" || !mobileNumberPattern.test(mobile_number))) {
    return authFailure(422, "Mobil nömrəni (050) 000-00-00 formatında daxil edin.");
  }
  const verifying = action === "otp/verify";
  const resetting = action === "reset-password";
  const otp_code = body?.otp_code;
  if ((verifying || resetting) && (typeof otp_code !== "string" || !/^\d{6}$/.test(otp_code))) {
    return authFailure(422, "Altı rəqəmli təsdiq kodunu daxil edin.");
  }
  if (resetting) {
    const error = resetPasswordError(body.password, body.password_confirmation);
    if (error) return authFailure(422, error);
  }
  const input = refreshing ? undefined : {
    mobile_number,
    ...(verifying || resetting ? { otp_code } : {}),
    ...(resetting ? { password: body.password, password_confirmation: body.password_confirmation } : {}),
  };
  const fallback = "Sorğu tamamlanmadı. Yenidən cəhd edin.";
  try {
    const { response, payload } = await authRequest(action, input, token);
    if (!response.ok || payload?.success !== true) {
      const nested = payload?.data?.otp;
      const error = authFailure(response.ok && !payload ? 502 : response.status, fallback,
        nested?.success === false ? nested : payload);
      return refreshing && [401, 403].includes(response.status) ? clearAuthSession(error) : error;
    }

    if (refreshing || verifying) {
      const data = payload.data;
      const customer = data?.customer ? parseCustomer(data.customer) : undefined;
      const outgoing = NextResponse.json({ success: true, customer, message: payload.message }, { headers: authHeaders });
      return setAuthSession(outgoing, data, refreshing && cookieStore.get(rememberedSessionCookie)?.value === "1");
    }

    if (payload.data?.otp?.success === false) {
      return authFailure(payload.data.otp.status || 422, "Təsdiq kodu göndərilmədi.", payload.data.otp);
    }
    if (resetting && body.resumeListing === true && request.headers.has("origin") &&
        !cookieStore.has(sessionCookie) && !payload.errors && !payload.data?.verification_required) {
      return resumeListingSession(mobile_number, body.password);
    }
    return NextResponse.json({
      success: true,
      message: typeof payload.message === "string" ? payload.message : undefined,
      ...otpPublicData(payload),
    }, { headers: authHeaders });
  } catch {
    return authFailure(502, fallback);
  }
}
