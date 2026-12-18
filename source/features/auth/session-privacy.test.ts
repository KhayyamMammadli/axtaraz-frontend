import test, { type TestContext } from "node:test";
import assert from "node:assert/strict";
import { accountSignal } from "./account-scope";
import { clearOtpChallenge, readOtpChallenge, rememberOtpChallenge } from "./otp-challenge";
import { logout, logoutFailure, refreshSession, subscribeSession } from "./session";
import { postAuth } from "./client-api";
import { readDraft, saveDraft } from "../messages/thread-drafts";

function mockGlobal(t: TestContext, key: string, value: unknown) {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, key);
  Object.defineProperty(globalThis, key, { configurable: true, value });
  t.after(() => {
    if (descriptor) Object.defineProperty(globalThis, key, descriptor);
    else Reflect.deleteProperty(globalThis, key);
  });
}

function storage() {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => items.set(key, value),
    removeItem: (key: string) => items.delete(key),
  };
}

test("OTP status text never enters storage, and expiry applies to memory and restored challenges", async t => {
  const store = storage();
  mockGlobal(t, "sessionStorage", store);
  t.after(clearOtpChallenge);
  t.mock.timers.enable({ apis: ["Date", "setTimeout"], now: 1_800_000_000_000 });
  const key = "axtar.otp-challenge";
  const phone = "(050) 000-00-00";
  const result = { otpMessage: "Private SMS", message: "Private status", expiresIn: 3, retryAfter: 1 };
  t.mock.method(globalThis, "fetch", async () => Response.json({ success: true, ...result }));
  assert.deepEqual(await postAuth("otp/send"), { success: true, expiresIn: 3, retryAfter: 1 });
  rememberOtpChallenge(phone, result);
  assert.doesNotMatch(store.getItem(key)!, /Private|message/i);
  assert.equal(readOtpChallenge()?.phone, phone);
  t.mock.timers.tick(3000);
  assert.equal(store.getItem(key), null);
  assert.equal(readOtpChallenge(), null);
  for (const sentAt of [Date.now() + 100, Date.now() - 3000]) {
    store.setItem(key, JSON.stringify({ phone, sentAt, result }));
    assert.equal(readOtpChallenge(), null);
    assert.equal(store.getItem(key), null);
  }
  store.setItem(key, JSON.stringify({ phone, sentAt: Date.now(), result }));
  assert.deepEqual(readOtpChallenge()?.result, { expiresIn: 3, retryAfter: 1 });
  assert.doesNotMatch(store.getItem(key)!, /Private/);
  rememberOtpChallenge(phone);
  t.mock.timers.tick(300000);
  assert.equal(readOtpChallenge(), null);
});

test("logout, upstream failure, timeout and peer-tab events invalidate account work and suppress stale profiles", async t => {
  const store = storage();
  const tab = new EventTarget();
  mockGlobal(t, "window", tab);
  mockGlobal(t, "localStorage", store);
  mockGlobal(t, "sessionStorage", storage());
  let profiles = 0;
  let attempts = 0;
  const key = "axtar-auth-event";
  const peerEvent = (value: string) => {
    store.setItem(key, value);
    tab.dispatchEvent(Object.assign(new Event("storage"), { key, newValue: value }));
  };
  t.mock.method(globalThis, "fetch", async (path: string, init: RequestInit) => {
    if (path === "/api/auth/profile") {
      profiles++;
      return Response.json({ customer: { id: profiles, name: "Test" } });
    }
    assert.equal(path, "/api/auth/logout");
    assert.ok(init.signal);
    attempts++;
    if (attempts === 1) return Response.json({ success: false }, { status: 502 });
    if (attempts === 2) throw new DOMException("Timeout", "TimeoutError");
    return Response.json({ success: true });
  });
  store.setItem(key, "logout-failed:1");
  const unsubscribe = subscribeSession(() => {});
  t.after(unsubscribe);
  await refreshSession();
  assert.equal(profiles, 0);
  peerEvent("login:2");
  await refreshSession();
  assert.equal(profiles, 1);
  saveDraft("1:thread-1", "private");
  await refreshSession();
  assert.equal(readDraft("1:thread-1"), "");
  for (let attempt = 1; attempt <= 2; attempt++) {
    saveDraft("2:thread-1", "private");
    const old = accountSignal();
    await assert.rejects(logout(), { message: logoutFailure });
    assert.equal(old.aborted, true);
    assert.equal(readDraft("2:thread-1"), "");
    assert.match(store.getItem(key)!, /^logout-failed:/);
    tab.dispatchEvent(new Event("focus"));
    await refreshSession();
    assert.equal(profiles, 2);
    assert.equal(attempts, attempt);
  }
  await logout();
  assert.match(store.getItem(key)!, /^logout:/);
  assert.equal(attempts, 3);
  peerEvent("login:3");
  await refreshSession();
  assert.equal(profiles, 3);
  for (const event of ["logout:4", "logout-failed:5"]) {
    const old = accountSignal();
    saveDraft("3:thread-1", "private");
    peerEvent(event);
    assert.equal(old.aborted, true);
    assert.equal(readDraft("3:thread-1"), "");
  }
  await refreshSession();
  assert.equal(profiles, 3);
});
