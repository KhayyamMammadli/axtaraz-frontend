import assert from "node:assert/strict";
import { test } from "node:test";
import { listingFilterQuery, subcategoryHref } from "@/features/listings/listing-filter-url";
import { saveEditedSearch } from "./subscription-edit";
import { reconcile, subscriptionTarget, validSubscriptions, type Subscription } from "./tracking";

const source: Subscription = {
  id: "3d499020-8f98-4523-9260-b6c29f910643",
  ...subscriptionTarget("/full-search?category=57&a12=3841&a13=camry&price_from=20000&price_to=25000")!,
  frequency: "instant", since: 10, expiresAt: 100, paused: false, known: ["1", "2"], unread: ["1", "2"],
};
const target = subscriptionTarget(source.href.replace("25000", "30000"), "Avtomobillər", "Toyota · Camry")!;
const other: Subscription = { ...source, id: undefined, href: "/full-search?category=65" };
const rows = [other, source];

test("editing preserves settings, takes the new results as a baseline and invalidates stale edits", () => {
  const next = saveEditedSearch(rows, source, target, "update", ["2", "3", "3"], 50);
  assert.equal(next.length, 2);
  assert.equal(next[0], other);
  const updated = next[1];
  assert.equal(updated.href, target.href);
  assert.equal(updated.label, target.label);
  assert.equal(updated.expiresAt, source.expiresAt);
  assert.equal(updated.frequency, source.frequency);
  assert.deepEqual(updated.known, ["2", "3"]);
  assert.deepEqual(updated.unread, ["2"]);
  assert.deepEqual(reconcile(updated, ["2", "3", "4"], 60).unread, ["2", "4"]);
  assert.deepEqual(validSubscriptions(next, 51), next);
  assert.equal(saveEditedSearch(next, source, target, "create", [], 60), next);
});

test("copy keeps the original intact, starts active and never inherits unread results", () => {
  const paused = { ...source, paused: true };
  const next = saveEditedSearch([paused], paused, target, "create", ["5"], 50);
  assert.equal(next.length, 2);
  assert.equal(next[1], paused);
  assert.equal(next[0].paused, false);
  assert.equal(next[0].expiresAt, paused.expiresAt);
  assert.deepEqual(next[0].unread, []);
  assert.equal(saveEditedSearch([paused], paused, target, "update", [], 50)[0].paused, true);
});

test("neither action overwrites another subscription, an unchanged query or a missing or expired record", () => {
  for (const action of ["create", "update"] as const) {
    assert.equal(saveEditedSearch(rows, source, other, action, [], 50), rows);
    assert.equal(saveEditedSearch(rows, source, source, action, [], 50), rows);
    assert.equal(saveEditedSearch(rows, source, target, action, [], 100), rows);
    const removed = [other];
    assert.equal(saveEditedSearch(removed, source, target, action, [], 50), removed);
  }
});

test("editing survives filter navigation without adding edit identifiers to saved URLs", () => {
  const params = new URLSearchParams({ category: "2", editSearch: source.id! });
  const href = subcategoryHref("/full-search?category=65", params);
  assert.equal(new URLSearchParams(href.split("?")[1]).get("editSearch"), source.id);
  const query = listingFilterQuery({ categoryId: "65" }, href.split("?")[1], "Bakı",
    { category: ["65"], ael_brand: ["samsung", "xiaomi"], ael_storage: ["128-gb"] },
    { price: { min: "500", max: "1200" } });
  assert.equal(new URLSearchParams(query).get("editSearch"), source.id);
  const stored = subscriptionTarget("/full-search?" + query)!;
  assert(!stored.href.includes("editSearch"));
  assert(stored.href.includes("ael_brand=samsung%2Cxiaomi"));
  assert(stored.href.includes("price_from=500"));
});
