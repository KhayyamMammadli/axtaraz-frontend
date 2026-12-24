import { test } from "node:test";
import assert from "node:assert/strict";
import { businessEntry, prepareRequest, requestAccess, stateOf, toggleClosed, type RequestFields } from "./business-requests";
import { businessInbox, submitBusinessRequest } from "./business-requests-api";
import { mapConversation } from "../messages/api";
import { packageQuotes } from "./package-match";

const now = Date.parse("2026-05-18T08:00:00Z");
const call: RequestFields = {
  kind: "call", subject: "", note: " İş vaxtı ", phone: "050 000 00 00",
  date: "2026-05-18", time: "12:01", consent: true,
};
const active = { id: 10, status: "active", level: "plus" };
const example = { id: 0, status: "draft", level: "start" };

test("all six plans distinguish customer requests and unpublished previews never get real access", () => {
  for (const plan of packageQuotes(30)) {
    assert.equal(requestAccess(example, true, plan.ids), plan.tier >= 1);
    assert.equal(requestAccess({ ...active, level: plan.slug }, false), plan.tier >= 1);
  }
  assert.equal(requestAccess(example, false, packageQuotes(30)[2].ids), false);
  assert.equal(requestAccess({ ...active, package: { id: 7, title: "Plus", status: "active",
    ends_at: new Date(now).toISOString() } }, false, undefined, now), false);
});

test("callback requires consent, a valid phone and a future time in Baku", () => {
  assert.equal(prepareRequest(call, now).phone, "+994500000000");
  for (const invalid of [{ consent: false }, { phone: "abc" }, { time: "11:59" }, { time: "12:00" },
    { time: "" }, { date: "2027-02-30" }, { date: "" }]) {
    assert.ok(prepareRequest({ ...call, ...invalid }, now).error);
  }
  assert.equal(prepareRequest({ ...call, kind: "price", subject: "   " }).text, undefined);
  assert.equal(prepareRequest({ ...call, kind: "price", subject: "Mebel" }).text, "Qiymət sorğusu\nMebel\nİş vaxtı");
});

test("only matching direct and ad conversations are visible, a new message reopens a closed conversation", () => {
  const row = mapConversation({ id: 21, type: "business", business: { id: 10 },
    message: { message: prepareRequest(call, now).text, id: 153, owner: false } });
  assert.equal(businessEntry(row, 4), undefined);
  assert.equal(businessEntry({ ...row, ownershipId: 4 }, 10), undefined);
  const entry = businessEntry(row, 10)!;
  assert.equal(entry.kind, "call");
  assert.equal(entry.phone, "+994500000000");
  const closed = toggleClosed(entry, {});
  assert.equal(stateOf(entry, closed), "closed");
  assert.equal(stateOf({ ...entry, version: 154 }, closed), "open");
  assert.equal(stateOf(entry, toggleClosed(entry, closed)), "open");
  assert.equal(stateOf({ ...entry, answered: true }, {}), "answered");
  assert.equal(businessEntry({ ...row, preview: "Geri zəng\nVaxt\nƏlaqə nömrəsi +994500000000,123" }, 10)?.phone, undefined);
});

test("message adapter uses only the selected business or its existing thread, refuses invalid recipients", async t => {
  const writes: unknown[] = [];
  let data: object = { business: { id: 10 } };
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    if (init.method === "POST") {
      assert.equal(url, "/api/my/messages");
      writes.push(JSON.parse(String(init.body)));
      return Response.json({ success: true });
    }
    assert.equal(url, "/api/my/messages/business/10");
    return Response.json({ data });
  });
  const send = () => submitBusinessRequest(10, "Sınaq", new AbortController().signal);
  await send();
  data = { meta_id: 30 };
  await send();
  for (data of [{ own: true }, { business: { id: 11 } }, { blocked: true, meta_id: 30 }, {}, { meta_id: 30, own: true }]) {
    await assert.rejects(send);
  }
  assert.deepEqual(writes, [{ business_id: 10, text: "Sınaq" }, { meta_id: 30, text: "Sınaq" }]);
});

test("owner inbox includes further pages without reading or marking individual threads", async t => {
  t.mock.method(globalThis, "fetch", async (url: string) => {
    assert.match(url, /^\/api\/my\/messages\/discussions\?page=[12]$/);
    const rows = url.endsWith("1") ? [{ id: 1, type: "business", business: { id: 11 } }] :
      [{ id: 2, product_params: { ownership_id: 10 }, message: { message: "Qiymət sorğusu\nMebel" } }];
    return Response.json({ data: { data: rows, last_page: 2, total: 2 } });
  });
  const result = await businessInbox(10, 1, new AbortController().signal);
  assert.deepEqual(result.entries.map(item => [item.id, item.kind]), [[2, "price"]]);
});
