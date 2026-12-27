import { test } from "node:test";
import assert from "node:assert/strict";
import { getOwnershipListingViews, getOwnershipOffers } from "./api";
import { businessViews, publicViewCount, sumListingViews } from "./profile-metrics-counts";

test("combined views respect official totals and distinguish a missing count from zero", () => {
  assert.deepEqual(businessViews(11, 20, 15), { views: 11, listingViews: 20, totalViews: 31 });
  assert.deepEqual(businessViews(0, 0, 15), { views: 0, listingViews: 0, totalViews: 0 });
  assert.equal(businessViews(11, null, 15).totalViews, 26);
  assert.equal(businessViews(null, null, 15).totalViews, null);
  assert.equal(businessViews(11, null, null).totalViews, null);
  assert.equal(businessViews(11, -1, 0.2).totalViews, null);
  assert.equal(businessViews(Number.MAX_SAFE_INTEGER, 10, 0).totalViews, null);
});

test("the profile displays plain numbers and explains the source when one count is missing", () => {
  assert.equal(publicViewCount(businessViews(11, 20, 15))?.text, "31");
  assert.equal(publicViewCount(businessViews(11, null, 15))?.text, "26");
  assert.equal(publicViewCount(businessViews(0, 0, 15))?.text, "0");
  const listings = publicViewCount(businessViews(null, null, 315));
  assert.equal(listings?.text, "315");
  assert.match(listings!.explanation, /^Elanlara 315 baxış/);
  const profile = publicViewCount(businessViews(12, null, null));
  assert.equal(profile?.text, "12");
  assert.match(profile!.explanation, /^Profilə 12 baxış/);
  assert.equal(publicViewCount(businessViews(null, null, null)), null);
  assert.equal(publicViewCount(businessViews(null, null, 0))?.text, "0");
  assert.match(publicViewCount(businessViews(null, null, 0))!.explanation, /^Elanlara 0 baxış/);
  assert.equal(publicViewCount(businessViews(0, null, null))?.text, "0");
  assert.equal(publicViewCount(businessViews(Number.MAX_SAFE_INTEGER, 1, null)), null);
});

const item = { id: 1, ownership_id: 9, view_count: 8, price: 10, title: "A", image: "", id_slug: "a" };
const other = { ...item, id: 2, view_count: 12, title: "B", id_slug: "b" };

test("an inventory total requires complete, owned rows, counted once per listing", () => {
  assert.equal(sumListingViews(9, [], 0), 0);
  assert.equal(sumListingViews(9, []), null);
  assert.equal(sumListingViews(9, [item, other, item], 2), 20);
  assert.equal(sumListingViews(9, [item, item], 2), null);
  assert.equal(sumListingViews(9, [item, { ...other, view_count: null }], 2), null);
  assert.equal(sumListingViews(9, [item, { ...other, ownership_id: 5 }], 2), null);
  assert.equal(sumListingViews(9, [item, { ...other, ownership: { id: 5 } }], 2), null);
  assert.equal(sumListingViews(9, [item, { ...other, view_count: Number.MAX_SAFE_INTEGER }], 2), null);
});

test("profile totals include unseen pages, even when only one listing matches the search", async t => {
  let secondPageTotal = 2;
  t.mock.method(globalThis, "fetch", async (input: string) => {
    const url = new URL(input);
    if (!url.pathname.endsWith("/products")) return Response.json({ id: 9, title: "Biznes" });
    const second = url.searchParams.get("page") === "2";
    return Response.json({
      success: true, data: [second ? other : item],
      meta: { total: second ? secondPageTotal : 2, per_page: 1, last_page: 2 },
    });
  });
  const filtered = await getOwnershipOffers(9, { page: 1, query: "B" });
  assert.equal(filtered.total, 1);
  assert.equal(filtered.items.length, 1);
  assert.equal(filtered.listingViews, 20);
  secondPageTotal = 3;
  assert.equal((await getOwnershipOffers(9, { page: 1, query: "" })).listingViews, null);
});

test("profiles without a listing tab reuse confirmed totals and empty inventories without fetching", async t => {
  const fetch = t.mock.method(globalThis, "fetch", () => { throw new Error("unexpected request"); });
  assert.equal(await getOwnershipListingViews({ id: 9, products_count: 0 }), 0);
  assert.equal(await getOwnershipListingViews({ id: 9, products_views_sum: 0 }), 0);
  assert.equal(await getOwnershipListingViews({ id: 9, products_views_sum: 42 }), 42);
  assert.equal(fetch.mock.callCount(), 0);
});

test("hidden listings contribute only a verified count across all pages", async t => {
  let secondRow = other;
  t.mock.method(globalThis, "fetch", async (input: string) => {
    const url = new URL(input);
    assert.ok(url.pathname.endsWith("/ownerships/9/products"));
    const second = url.searchParams.get("page") === "2";
    return Response.json({ data: [second ? secondRow : item], meta: { total: 2, last_page: 2 } });
  });
  const business = { id: 9, products_count: 2 };
  const views = await getOwnershipListingViews(business);
  assert.equal(views, 20);
  assert.equal(businessViews(7, null, views).totalViews, 27);
  secondRow = { ...other, ownership_id: 8 };
  assert.equal(await getOwnershipListingViews(business), null);
});
