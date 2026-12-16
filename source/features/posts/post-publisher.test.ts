import assert from "node:assert/strict";
import test from "node:test";
import { confirmPostPublisher } from "./post-publisher";

test("F063 a changed publisher, closed business and network failure stop publication", async t => {
  let data = { id: 3, status: "active" };
  const request = t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    assert.equal(init.cache, "no-store");
    assert.equal(url, "/api/my/ownerships/3");
    if (data.status === "offline") throw new Error();
    return Response.json({ success: true, data });
  });
  assert.equal(await confirmPostPublisher(-1), false);
  assert.equal(await confirmPostPublisher(3), true);
  data = { id: 2, status: "active" };
  assert.equal(await confirmPostPublisher(3), false);
  data = { id: 3, status: "pending" };
  assert.equal(await confirmPostPublisher(3), false);
  data.status = "offline";
  assert.equal(await confirmPostPublisher(3), false);
  assert.equal(request.mock.callCount(), 4);
});
