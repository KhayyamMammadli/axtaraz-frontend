import type { AuthResult } from "./client-api";
import { mobileNumberPattern } from "./phone";

const challengeKey = "axtar.otp-challenge";

type Challenge = { phone: string; sentAt: number; result: AuthResult };
let current: Challenge | null = null;

export function rememberOtpChallenge(phone: string, { message, otpMessage, expiresIn, retryAfter }: AuthResult) {
  current = { phone, sentAt: Date.now(), result: { message, otpMessage, expiresIn, retryAfter } };
  try { sessionStorage.setItem(challengeKey, JSON.stringify(current)); } catch { /* Keep the challenge in memory for this navigation. */ }
}

export function readOtpChallenge(): Challenge | null {
  if (current) return current;
  try {
    const challenge = JSON.parse(sessionStorage.getItem(challengeKey) ?? "null");
    return challenge && mobileNumberPattern.test(challenge.phone) && Number.isFinite(challenge.sentAt) && challenge.result
      ? challenge : null;
  } catch { return null; }
}

export function clearOtpChallenge() {
  current = null;
  try { sessionStorage.removeItem(challengeKey); } catch { /* Storage may be unavailable. */ }
}
