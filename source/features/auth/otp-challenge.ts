import type { AuthResult } from "./client-api";
import { mobileNumberPattern } from "./phone";

const challengeKey = "axtar.otp-challenge";
const fallbackLifetime = 5 * 60; // Storage lifetime when the server omitted an expiry.
type Challenge = { phone: string; sentAt: number; result: Pick<AuthResult, "expiresIn" | "retryAfter"> };
let current: Challenge | null = null;
let expiry: ReturnType<typeof setTimeout> | undefined;

function seconds(value: unknown) {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0 && value <= 86400 ? value : undefined;
}

export function clearOtpChallenge() {
  clearTimeout(expiry);
  current = null;
  try { sessionStorage.removeItem(challengeKey); } catch { /* Storage may be unavailable. */ }
}

function retain(phone: string, sentAt: number, result: Challenge["result"]) {
  const expiresIn = seconds(result.expiresIn);
  const retryAfter = seconds(result.retryAfter);
  const now = Date.now();
  const remaining = sentAt + (expiresIn ?? fallbackLifetime) * 1000 - now;
  if (typeof phone !== "string" || !mobileNumberPattern.test(phone) || !Number.isSafeInteger(sentAt) ||
      sentAt > now || remaining <= 0 || (result.expiresIn != null && !expiresIn)) {
    clearOtpChallenge();
    return null;
  }
  clearTimeout(expiry);
  current = { phone, sentAt, result: { expiresIn, retryAfter } };
  expiry = setTimeout(clearOtpChallenge, remaining);
  // Rewriting also strips status text and unrelated fields from older app versions.
  try { sessionStorage.setItem(challengeKey, JSON.stringify(current)); } catch { /* Memory only. */ }
  return current;
}

export function rememberOtpChallenge(phone: string, result: AuthResult = {}) {
  retain(phone, Date.now(), result);
}

export function readOtpChallenge(): Challenge | null {
  try {
    const challenge = current ?? JSON.parse(sessionStorage.getItem(challengeKey) ?? "null");
    if (challenge?.result && typeof challenge.result === "object" && !Array.isArray(challenge.result)) {
      return retain(challenge.phone, challenge.sentAt, challenge.result);
    }
  } catch { /* Discard invalid entries. */ }
  clearOtpChallenge();
  return null;
}
