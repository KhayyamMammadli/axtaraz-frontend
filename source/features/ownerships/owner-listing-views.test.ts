import assert from "node:assert/strict";
import { test } from "node:test";
import { ownerListingViews } from "./owner-listing-views";
import { businessViews, publicViewCount } from "./profile-metrics-counts";

test("guest label does not reveal the split, including in its tooltip", () => {
  const summary = publicViewCount(businessViews(180, 320, null))!;
  assert.equal(summary.text, "500");
  assert.doesNotMatch(summary.explanation, /180|320/);
});

test("owner report covers pages and the right business, with duplicate titles and missing counts", async t => {
  const ad = { title: "Eyni başlıq", business: { id: 6 } };
  const pages = [
    [{ ...ad, id: "1", views: 120 }, { ...ad, id: "2", views: 0 }, { ...ad, id: "3", views: 99, business: { id: 7 } }],
    [{ ...ad, id: "1", views: 110 }, { id: "4", views: 200 }, { id: "5", views: 90 }, { ...ad, id: "7", views: -1 }],
  ];
  const requests = t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    assert.equal(init.cache, "no-store");
    const page = Number(new URL(url, "https://axtar.az").searchParams.get("page"));
    return Response.json({ success: true, data: { items: pages[page - 1], meta: { current_page: page, last_page: 2 } } });
  });
  const rows = await ownerListingViews(6, [{ id: 4, ownerId: 6, title: "B" }, { id: 5, ownerId: 7, title: "C" }], new AbortController().signal);
  assert.equal(requests.mock.callCount(), 2);
  assert.deepEqual(rows.map(({ id, views }) => [id, views]), [[4, 200], [1, 120], [2, 0], [7, null]]);
});

test("invalid account pages never appear as no listings", async t => {
  t.mock.method(globalThis, "fetch", async () => Response.json({ success: true, data: { items: [] } }));
  await assert.rejects(ownerListingViews(6, [], new AbortController().signal), /natamam/);
});
