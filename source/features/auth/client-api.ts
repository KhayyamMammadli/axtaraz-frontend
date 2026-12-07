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
  constructor(message: string, readonly status: number, readonly verificationRequired = false, readonly accountDeleted = false, readonly restoreUntil?: string) {
    super(message);
  }
}

export async function postAuth(path: string, data?: object): Promise<AuthResult> {
  const response = await fetch(`/api/auth/${path}`, {
    method: "POST",
    ...(data ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) } : {}),
    cache: "no-store",
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok || payload?.success !== true) {
    const details = payload?.errors && typeof payload.errors === "object"
      ? [...new Set(Object.values(payload.errors).flat().filter(value => typeof value === "string"))].join("\n")
      : "";
    const deleted = payload?.accountDeleted === true;
    throw new AuthError(deleted ? payload.message : details || payload?.message || "Sorğu tamamlanmadı. Yenidən cəhd edin.", response.status, payload?.verificationRequired === true,
      payload?.accountDeleted === true, typeof payload?.restoreUntil === "string" ? payload.restoreUntil : undefined);
  }
  return payload;
}
