import assert from "node:assert/strict";
import { test } from "node:test";
import { verifiedDiscount } from "./discount";
import { toListings } from "./api";
import { highlightGroups } from "@/features/search/result-highlights";
import { newDeals, savedTimes } from "@/features/favorites/price-alerts";

const day = 86400000;
const now = Date.UTC(2026, 10, 20);
const iso = (t: number) => new Date(t).toISOString();
const evidence = { price_drop_at: iso(now), price_before_since: iso(now - 3 * day), price_before: 120, lowest_price_30d: 100 };

test("discount compares the lowest price, with inclusive percentage and absolute thresholds", () => {
  const result = verifiedDiscount(evidence, 95, "69", "offer", now);
  assert.deepEqual(result, { reference: 100, saved: 5, campaignEnd: now + 7 * day, priceDropAt: now, discountPercent: 5 });
  assert.equal(verifiedDiscount(evidence, 95.01, "69", "offer", now), undefined);
  for (const category of ["57", "79", "3"]) {
    assert.equal(verifiedDiscount(evidence, "99.00", category, "offer", now)?.discountPercent, 1);
    assert.equal(verifiedDiscount(evidence, 99.01, category, "offer", now), undefined);
  }
  assert.equal(verifiedDiscount({ ...evidence, lowest_price_30d: 10 }, 9.1, "69", "offer", now), undefined);
  assert.equal(verifiedDiscount(evidence, 90, "165", "offer", now), undefined);
  assert.equal(verifiedDiscount(evidence, 90, "69", "lost", now), undefined);
  assert.equal(verifiedDiscount(evidence, 90, "69", "wanted", now), undefined);
});

test("unverified, too short, future, stale or ended discounts never receive a badge", () => {
  for (const change of [{ price_before_since: iso(now - 3 * day + 1) }, { lowest_price_30d: undefined },
    { price_drop_at: "2026-02-30 00:00:00" }, { lowest_price_30d: 130 }, { discount_ends_at: iso(now) },
    { price_drop_at: iso(now + 1) }, { price_before: null }, { price_before_since: undefined }]) {
    assert.equal(verifiedDiscount({ ...evidence, ...change }, 90, "69", "offer", now), undefined);
  }
  assert.equal(verifiedDiscount(evidence, 90, "69", "offer", now + 7 * day), undefined);
  assert.equal(verifiedDiscount({ ...evidence, price_drop_at: "2026-11-20 04:00:00", discount_ends_at: iso(now + day) }, 90, "69", "offer", now)?.campaignEnd, now + day);
  assert.equal(verifiedDiscount({ ...evidence, lowest_price_30d: undefined, price_before_since: iso(now - 30 * day) }, 90, "69", "offer", now)?.reference, 120);
});

test("free discount on an ordinary card, search, favorites and expiry", async () => {
  const t = Date.now() - 5000;
  const product = { ...evidence, id: 19, id_slug: "x", title: "abc", image: "", status: "active", price: 90,
    price_drop_at: iso(t), price_before_since: iso(t - 4 * day), category_id: 69, ad_type: "offer" };
  const rows = await toListings([product, { ...product, id: 20, status: "inactive" }, { ...product, id: 21, price_before_since: undefined }]);
  assert.equal(rows[0].oldPrice, "100 ₼");
  assert.equal(rows[0].discountPercent, 10);
  assert.deepEqual(highlightGroups(rows, t).groups.sale, [rows[0]]);
  assert.deepEqual(highlightGroups(rows, t + 7 * day).groups.sale, []);
  const earlier = savedTimes([19, 20], {}, t - 100);
  assert.deepEqual(newDeals(rows, earlier, t), [rows[0]]);
  assert.deepEqual(newDeals(rows, savedTimes([19], {}, t + 100), t + 101), []);
  assert.deepEqual(newDeals(rows, savedTimes([20], earlier, t), t), []);
  assert.deepEqual(newDeals(rows, earlier, t + 7 * day), []);
});

test("legacy API keeps the previous price without manufacturing an alert or verified discount", async () => {
  const product = { id: 7, id_slug: "old", title: "Test", image: "", category_id: 69,
    ad_type: "offer", status: "active", price: 90, price_before: "100.00" };
  const rows = await toListings([product, { ...product, id: 8, price: 101 },
    { ...product, id: 9, ad_type: "wanted" }, { ...product, id: 10, discount_ends_at: iso(now) }]);
  assert.deepEqual(rows.map(row => row.oldPrice), ["100 ₼", undefined, undefined, undefined]);
  assert.equal(rows[0].discountPercent, undefined);
  assert.equal(rows[0].priceDropAt, undefined);
});
