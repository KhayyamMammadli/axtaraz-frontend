import { isRegisteredEmail, isRegisteredPhone } from "./registration-conflict";

export type AuthResult = {
  success?: boolean;
  message?: string;
  otpMessage?: string;
  expiresIn?: number;
  retryAfter?: number;
  verificationRequired?: boolean;
  customer?: unknown;
  signedIn?: boolean;
};

const genericFailure = "Sorğu tamamlanmadı. Yenidən cəhd edin.";

export function listingAuthFailure(error: unknown, registration: boolean) {
  const action = registration ? "Qeydiyyat" : "Hesaba giriş";
  if (error instanceof AuthError && error.message && error.message !== genericFailure) return error.message;
  const reason = error instanceof AuthError && error.status === 403
    ? "Bu səhifədə sorğuya icazə verilmədi."
    : "Bağlantını yoxlayıb yenidən cəhd edin.";
  return action + " tamamlanmadı. " + reason + " Elan göndərilməyib. Doldurduğunuz məlumatlar formadadır.";
}

export class AuthError extends Error {
  constructor(message: string, readonly status: number, readonly verificationRequired = false, readonly accountDeleted = false, readonly restoreUntil?: string, readonly retryAfter?: number, readonly registrationConflict?: "phone" | "email") {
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
    const conflict = path !== "register" || deleted ? undefined
      : isRegisteredPhone(response.status, payload) ? "phone"
      : isRegisteredEmail(response.status, payload) ? "email" : undefined;
    const message = conflict === "email" ? "Bu e-poçt ünvanı artıq istifadə olunur."
      : conflict === "phone" ? "Bu mobil nömrə ilə artıq hesab açılıb."
      : deleted ? payload.message : details || payload?.message || genericFailure;
    throw new AuthError(message, response.status, payload?.verificationRequired === true,
      payload?.accountDeleted === true, typeof payload?.restoreUntil === "string" ? payload.restoreUntil : undefined,
      Number.isSafeInteger(seconds) && seconds > 0 ? seconds : undefined,
      conflict);
  }
  if (sendingCode) return { success: true, expiresIn: payload.expiresIn, retryAfter: payload.retryAfter };
  return payload;
}
