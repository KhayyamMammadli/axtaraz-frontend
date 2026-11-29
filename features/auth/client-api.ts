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
  constructor(message: string, readonly status: number, readonly verificationRequired = false) {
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
    throw new AuthError(details || payload?.message || "Sorğu tamamlanmadı. Yenidən cəhd edin.", response.status, payload?.verificationRequired === true);
  }
  return payload;
}
