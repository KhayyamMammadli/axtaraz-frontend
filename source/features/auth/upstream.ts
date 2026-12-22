import { NextResponse } from "next/server";
import { AXTAR_API_BASE_URL } from "@/features/axtar-api";
import { cookieOptions, sessionCookie, rememberedSessionCookie, refreshDueCookie } from "./server-session";

export const authHeaders = { "Cache-Control": "no-store" };

export async function authRequest(path: string, data?: object, token?: string) {
  const response = await fetch(new URL(`auth/${path}`, AXTAR_API_BASE_URL), {
    method: "POST",
    headers: { Accept: "application/json", ...(data ? { "Content-Type": "application/json" } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: data ? JSON.stringify(data) : undefined,
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(15000),
  });
  return { response, payload: await response.json().catch(() => null) };
}

const waitSeconds = (value: unknown) => typeof value === "number" && Number.isSafeInteger(value) && value > 0 && value <= 86400 ? value : undefined;

export function authFailure(status: number, message: string, payload?: { message?: unknown; errors?: unknown; code?: unknown; retry_after?: unknown }) {
  // The API puts its machine code and the wait (seconds) next to the field errors: they are not texts for the visitor
  const { code: errorCode, retry_after: errorWait, ...errors } = (payload?.errors && typeof payload.errors === "object" ? payload.errors : {}) as Record<string, unknown>;
  const code = payload?.code ?? errorCode;
  const retryAfter = waitSeconds(payload?.retry_after ?? errorWait);
  // The API answers its refusals with HTTP 200: one with a wait is a limit (429)
  const validStatus = [400, 401, 403, 404, 409, 410, 422, 429].includes(status) ? status : status >= 200 && status < 300 ? (retryAfter ? 429 : 422) : 502;
  return NextResponse.json({
    success: false,
    message: validStatus !== 502 && typeof payload?.message === "string" ? payload.message : message,
    ...(validStatus !== 502 && Object.keys(errors).length ? { errors } : {}),
    ...(validStatus !== 502 && typeof code === "string" ? { code } : {}),
    ...(validStatus !== 502 && retryAfter ? { retryAfter } : {}),
  }, { status: validStatus, headers: authHeaders });
}

const rememberAge = 30 * 24 * 60 * 60;

export function setAuthSession(response: NextResponse, data: { token?: unknown; expires_in?: unknown; expires_at?: unknown }, remember: boolean) {
  if (typeof data?.token !== "string" || !data.token || data.token.length > 3800) throw new Error("Invalid session");
  const ttl = Number(data.expires_in);
  const expiry = typeof data.expires_at === "string" ? Date.parse(data.expires_at) : NaN;
  const expiresIn = Number.isFinite(ttl) && ttl > 0 ? ttl * 1000 : expiry - Date.now();
  const refreshAfter = Number.isFinite(expiresIn) && expiresIn > 0
    ? Math.max(1000, Math.min(expiresIn * 0.8, expiresIn - 30000))
    : 30 * 60 * 1000;
  const options = { ...cookieOptions, ...(remember ? { maxAge: rememberAge } : {}) };
  response.cookies.set(sessionCookie, data.token, options);
  response.cookies.set(refreshDueCookie, String(Date.now() + refreshAfter), options);
  response.cookies.set(rememberedSessionCookie, remember ? "1" : "", remember ? options : { ...options, maxAge: 0 });
  return response;
}

export function clearAuthSession(response: NextResponse) {
  for (const key of [sessionCookie, refreshDueCookie, rememberedSessionCookie]) {
    response.cookies.set(key, "", { ...cookieOptions, maxAge: 0 });
  }
  return response;
}

export function otpPublicData(payload: { data?: { otp?: object; expires_in?: unknown; retry_after?: unknown }; otp?: object; expires_in?: unknown; retry_after?: unknown }) {
  const nested = payload?.data?.otp ?? payload?.otp ?? {};
  const otp = nested as { expires_in?: unknown; retry_after?: unknown; message?: unknown };
  return {
    expiresIn: waitSeconds(otp.expires_in ?? payload?.data?.expires_in ?? payload?.expires_in),
    retryAfter: waitSeconds(otp.retry_after ?? payload?.data?.retry_after ?? payload?.retry_after),
    otpMessage: typeof otp.message === "string" ? otp.message : undefined,
  };
}
