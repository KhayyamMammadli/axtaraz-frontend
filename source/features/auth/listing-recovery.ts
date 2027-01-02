import { NextResponse } from "next/server";
import { authHeaders, authRequest, setAuthSession } from "./upstream";
import { parseCustomer } from "./types";

// Only called after the upstream reset has verified the code and changed the password.
// A successful reset alone must never create a session.
export async function resumeListingSession(mobileNumber: string, password: string) {
  const manual = () => NextResponse.json({ success: true, signedIn: false }, { headers: authHeaders });
  try {
    const { response, payload } = await authRequest("login", { mobile_number: mobileNumber, password });
    const data = payload?.data;
    if (!response.ok || payload?.success !== true || payload.errors?.account_deleted ||
        payload.errors?.verification_required || data?.verification_required) return manual();

    const customer = parseCustomer(data?.customer);
    const digits = customer.mobile_number.replace(/[ ()+-]/g, "");
    const local = mobileNumber.replace(/\D/g, "");
    if (customer.id <= 0 || !["1", "active"].includes(customer.status.toLowerCase()) ||
        (digits !== local && digits !== "994" + local.slice(1))) return manual();

    const result = NextResponse.json({ success: true, signedIn: true, customer }, { headers: authHeaders });
    return setAuthSession(result, data, false);
  } catch {
    // The reset is complete. Preserve the draft and allow ordinary login without reusing the OTP.
    return manual();
  }
}
