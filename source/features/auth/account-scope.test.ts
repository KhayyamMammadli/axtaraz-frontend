import assert from "node:assert/strict";
import test from "node:test";
import { accountPages } from "../account/account-pages";
import { defaultAvatar, proxyRequest, safeImage } from "../messages/api";
import { mapNotification } from "../notifications/api";
import { loadPayment, loadBusinessPackages } from "../payments/api";
import { gatewayDestination } from "../payments/payment-review";
import { uploadImage } from "../uploads/upload-image";
import { uploadVideo } from "../uploads/upload-video";
import { endAccountScope, subscribeToAccountChange } from "./account-scope";

const aborted = { name: "AbortError" };

test("switching accounts while reading a response discards private data and stops further pages", async t => {
  const fetch = t.mock.method(globalThis, "fetch", async () => ({
    ok: true,
    json: async () => {
      endAccountScope();
      return { success: true, data: { items: [{ id: 1 }], meta: { last_page: 3 } } };
    },
  }));
  await assert.rejects(accountPages("/api/my/listings", new AbortController().signal), aborted);
  assert.equal(fetch.mock.callCount(), 1);
  await assert.rejects(loadPayment("123"), aborted);
  await assert.rejects(proxyRequest("/api/my/messages", ""), aborted);
});

test("public prices and subsequent requests remain available after a session switch", async t => {
  t.mock.method(globalThis, "fetch", async () => {
    endAccountScope();
    return Response.json({ success: true, data: [] });
  });
  assert.deepEqual(await loadBusinessPackages(), []);
});

test("a queued image cannot be sent on the next account and a stale video cannot start sending parts", async t => {
  const fetch = t.mock.method(globalThis, "fetch", async () => {
    endAccountScope();
    return Response.json({ success: true, data: { id: "a".repeat(36), chunk_size: 16 } });
  });
  const image = uploadImage("trace", new File(["x"], "a.png"));
  endAccountScope();
  await assert.rejects(image, aborted);
  assert.equal(fetch.mock.callCount(), 0);
  await assert.rejects(uploadVideo(new File(["x"], "a.mp4"), {
    signal: new AbortController().signal,
    onStarted: () => assert.fail("stale video"),
    onProgress: () => assert.fail("stale progress"),
  }), aborted);
  assert.equal(fetch.mock.callCount(), 1);
});

test("notification, payment and avatar destinations stay within their intended formats", () => {
  const href = (url: string) => mapNotification({ id: 1, data: { url } })?.href;
  assert.equal(href("/ad/1?q=test"), "/ad/1?q=test");
  for (const url of ["/\n/other.example", "/a/..//other.example", "//other.example"]) {
    assert.equal(href(url), null);
  }
  assert.equal(gatewayDestination("/\n/other.example", "https://axtar.az"), null);
  assert.equal(safeImage("https://user@other.example/avatar"), defaultAvatar);
  assert.equal(safeImage("http://api.axtar.az/avatar"), "https://api.axtar.az/avatar");
});

test("an upload editor still observes subsequent account switches until unmounted", () => {
  let changes = 0;
  const unsubscribe = subscribeToAccountChange(() => { changes++; });
  endAccountScope();
  endAccountScope();
  unsubscribe();
  endAccountScope();
  assert.equal(changes, 2);
});
