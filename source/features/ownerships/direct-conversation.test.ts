import assert from "node:assert/strict";
import test from "node:test";
import { checkCardAccess } from "./use-card-access";
import { directConversation, findDirectConversation } from "./direct-conversation";

test("F225 profile chat opens only the customer's explicit, product-free business thread", () => {
  const row = { type: "business", id: 17, ownership_id: 8, created_by_id: 5 };
  assert.equal(directConversation(row, 8, 5), 17);
  for (const other of [{ product_params: { id: 10 } }, { product_id: 12 }, { blocked: true },
    { ownership_id: 9 }, { type: "ad" }, { created_by_id: 7 }, { id: -1 }, { created_by_id: null }]) {
    assert.equal(directConversation({ ...row, ...other }, 8, 5), null);
  }
  assert.equal(directConversation({ ...row, ownership_id: -1 }, -1, 5), null);
});

test("malformed IDs cannot match an account or business", () => {
  const row = { type: "business", id: "1", ownership_id: "1", created_by_id: "1" };
  assert.equal(directConversation(row, 1, 1), 1);
  for (const key of ["id", "ownership_id", "created_by_id"]) {
    for (const value of [true, [1], "1.0", "01", "1e0"]) {
      assert.equal(directConversation({ ...row, [key]: value }, 1, 1), null);
    }
  }
});

test("business lookup ignores revoked requests and a new account can start a fresh lookup", async () => {
  const controller = new AbortController();
  const row = { type: "business", id: 17, ownership_id: 8, created_by_id: 5 };
  const response = { data: [row], last_page: 9 };
  await assert.rejects(findDirectConversation(8, 5, controller.signal, async () => {
    controller.abort();
    return response;
  }), { name: "AbortError" });
  let calls = 0;
  const result = await findDirectConversation(8, 6, new AbortController().signal, async page => {
    calls++;
    return page === 1 ? response : { ...response, data: [{ ...row, id: 18, created_by_id: 6 }] };
  });
  assert.equal(calls, 2);
  assert.equal(result, 18);
});

test("card access rejects another business, a revoked owner and a late authenticated response", async t => {
  let status = 200;
  const controller = new AbortController();
  t.mock.method(globalThis, "fetch", async () => Response.json({
    success: true, data: { id: 11, status: "active", subdomain: "shop1", package: { status: "active", title: "premium" } },
  }, { status }));
  assert.equal(await checkCardAccess(11, controller.signal), "shop1.axtar.az");
  assert.equal(await checkCardAccess(12, controller.signal), undefined);
  status = 403;
  assert.equal(await checkCardAccess(11, controller.signal), undefined);
  status = 200;
  const pending = checkCardAccess(11, controller.signal);
  controller.abort();
  await assert.rejects(pending, { name: "AbortError" });
});
