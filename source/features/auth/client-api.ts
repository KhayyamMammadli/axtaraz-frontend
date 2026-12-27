import { isRegisteredPhone } from "./registration-conflict";

export type AuthResult = {
  success?: boolean;
  message?: string;
  otpMessage?: string;
  expiresIn?: number;
  retryAfter?: number;
  verificationRequired?: boolean;
  customer?: unknown;
};

export class AuthError extends Error {
  constructor(message: string, readonly status: number, readonly verificationRequired = false, readonly accountDeleted = false, readonly restoreUntil?: string, readonly retryAfter?: number, readonly registeredPhone = false) {
    super(message);
  }
}

export async function postAuth(path: string, data?: object): Promise<AuthResult> {
  const sendingCode = path === "forgot-password" || path === "otp/send";
  const response = await fetch(`/api/auth/${path}`, {
    method: "POST",
    ...((sendingCode || path === "logout") && typeof AbortSignal.timeout === "function"
      ? { signal: AbortSignal.timeout(path === "logout" ? 18000 : 15000) } : {}),
    ...(data ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) } : {}),
    cache: "no-store",
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok || payload?.success !== true) {
    const details = payload?.errors && typeof payload.errors === "object"
      ? [...new Set(Object.values(payload.errors).flat().filter(value => typeof value === "string"))].join("\n")
      : "";
    const deleted = payload?.accountDeleted === true;
    const seconds = Number(response.headers.get("Retry-After") ?? payload?.retryAfter ?? payload?.retry_after);
    throw new AuthError(deleted ? payload.message : details || payload?.message || "Sorğu tamamlanmadı. Yenidən cəhd edin.", response.status, payload?.verificationRequired === true,
      payload?.accountDeleted === true, typeof payload?.restoreUntil === "string" ? payload.restoreUntil : undefined,
      Number.isSafeInteger(seconds) && seconds > 0 ? seconds : undefined,
      path === "register" && isRegisteredPhone(response.status, payload));
  }
  if (sendingCode) return { success: true, expiresIn: payload.expiresIn, retryAfter: payload.retryAfter };
  return payload;
}
