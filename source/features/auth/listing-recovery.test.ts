import assert from "node:assert/strict";
import test from "node:test";
import { resumeListingSession } from "./listing-recovery";
import { sessionCookie, rememberedSessionCookie } from "./server-session";

const number = "(050) 000-00-00";
const customer = { id: 27, name: "Test", mobile_number: "994500000000", status: "1" };
const data = { token: "test-session", customer };

test("listing recovery uses ordinary login and a nonpersistent HttpOnly session", async t => {
  const login = t.mock.method(globalThis, "fetch", async () => Response.json({ success: true, data }));
  const response = await resumeListingSession(number, "test-password");
  assert.equal(login.mock.callCount(), 1);
  const [url, init] = login.mock.calls[0].arguments;
  assert.ok(String(url).endsWith("/auth/login"));
  assert.deepEqual(JSON.parse(String(init?.body)), { mobile_number: number, password: "test-password" });
  const cookie = response.cookies.get(sessionCookie);
  assert.ok(cookie?.httpOnly);
  assert.equal(cookie.sameSite, "lax");
  assert.equal(cookie.maxAge, undefined);
  assert.equal(response.cookies.get(rememberedSessionCookie)?.maxAge, 0);
  assert.equal(response.headers.get("Cache-Control"), "no-store");
  const text = await response.text();
  assert.doesNotMatch(text, /test-session|test-password|otp_code/);
  assert.equal(JSON.parse(text).signedIn, true);
});

test("a mismatched profile, refused login, additional verification or missing token requires manual login", async t => {
  const replies = [
    { success: false, data },
    { success: true, data: { customer } },
    { success: true, data: { ...data, verification_required: true } },
    { success: true, data: { ...data, customer: { ...customer, mobile_number: "994500000001" } } },
    { success: true, data: { ...data, customer: { ...customer, status: "0" } } },
    { success: true, data, errors: { account_deleted: true } },
  ];
  const login = t.mock.method(globalThis, "fetch", async () => {
    if (!replies.length) throw new TypeError("Offline");
    return Response.json(replies.shift());
  });
  const count = replies.length + 1;
  for (let i = 0; i < count; i++) {
    const response = await resumeListingSession(number, "test-password");
    assert.deepEqual(await response.json(), { success: true, signedIn: false });
    assert.equal(response.headers.has("set-cookie"), false);
  }
  assert.equal(login.mock.callCount(), count);
});
