import assert from "node:assert/strict";
import test from "node:test";
import { authFailure } from "./upstream";
import { formatWait } from "./use-otp-limit";

test("the wait is written in seconds, minutes and hours", () => {
  assert.equal(formatWait(45), "45 san");
  assert.equal(formatWait(60), "1 dəq 00 san");
  assert.equal(formatWait(65), "1 dəq 05 san");
  assert.equal(formatWait(86399), "23 saat 59 dəq");
});

test("the machine code of the API is not an error text, the wait goes to the browser", async () => {
  const limited = await authFailure(429, "x", { message: "Səbəb", errors: { code: "expired_at_error", retry_after: 65 } }).json();
  assert.deepEqual(limited, { success: false, message: "Səbəb", code: "expired_at_error", retryAfter: 65 });
  const nested = await authFailure(429, "x", { message: "Səbəb", code: "need_to_wait_next", retry_after: 20 }).json();
  assert.equal(nested.retryAfter, 20);
  assert.equal(authFailure(200, "x", { errors: { code: "expired_at_error", retry_after: 65 } }).status, 429);
  assert.equal(authFailure(200, "x", { errors: { code: "wrong_code" } }).status, 422);
  const fields = await authFailure(422, "x", { message: "m", errors: { email: ["Səhv"] } }).json();
  assert.deepEqual(fields.errors, { email: ["Səhv"] });
});
