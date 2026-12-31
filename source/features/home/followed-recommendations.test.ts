import { test } from "node:test";
import assert from "node:assert/strict";
import type { Listing } from "@/features/listings/data";
import { followedRecommendations, type FeedInterests } from "./followed-recommendations";
import { priorityFeed, appendPage } from "./priority-feed";

const now = Date.parse("2026-12-23T12:00:00Z");
const interests: FeedInterests = {
  now, favorites: { ownerships: [6, 7, 8, 9], products: [] },
  views: [{ product: 45, category: "94", at: now }],
};
function ad(id: number, businessId = 6, categoryId = "94", age = 1): Listing {
  return {
    id: String(id), categoryId, publishedAt: new Date(now - age * 86_400_000).toISOString(),
    slug: "test-" + id, business: { id: businessId, name: "Business" },
    title: "Listing", price: "49 ₼", image: "", location: "Bakı", age: "",
  };
}
const feed = (items: Listing[], page = 1, lastPage = 1) => ({ items, page, total: items.length, lastPage });
const ids = (items: Listing[]) => items.map(row => Number(row.id));

test("boost only relevant, new, public, unseen ads and use business IDs, not names", () => {
  const pool = [ad(1, 6, "56"), ad(2, 6, "94", 16), ad(3, 6, "94", -1),
    ad(4, 10), ad(5, 6, "94", 4), ad(6), ad(45), { ...ad(7, 7), publishedAt: undefined },
    { ...ad(8, 9), inactive: { status: "disabled", label: "Inactive", reason: "Expired" } }];
  assert.deepEqual(ids(followedRecommendations(pool, interests)), [6]);
  assert.deepEqual(followedRecommendations(pool, { ...interests, favorites: { ownerships: [], products: [] } }), []);
});

test("cold start uses follows, saved categories refine the result and other sellers keep their order", () => {
  const pool = [ad(1, 6), ad(2, 7, "32", 2), ad(3, 8), ad(4, 9), ad(5, 17, "32")];
  assert.deepEqual(ids(followedRecommendations(pool, { ...interests, views: [] })), [1, 3, 4]);
  assert.deepEqual(ids(followedRecommendations(pool, {
    ...interests, views: [], favorites: { ...interests.favorites, products: [5] },
  })), [2]);
});

test("new followed ads enter only recommended, one per business, at the place of their date", () => {
  const source = feed([ad(20, 25), ad(18, 25), ad(16, 25)], 1, 2);
  const latest = feed([ad(21, 25), ad(19), ad(12, 7), ad(10, 6, "32")]);
  const result = priorityFeed("recommended", source, latest, [], interests);
  // 12 is older than the last loaded ad: it waits for the next page
  assert.deepEqual(ids(result.items), [20, 19, 18, 16]);
  assert.deepEqual(result.next, { tab: "recommended", page: 2 });
  const more = appendPage(source, feed([ad(14, 25), ad(11, 25)], 2, 2));
  assert.deepEqual(ids(priorityFeed("recommended", more, latest, [], interests).items), [20, 19, 18, 16, 14, 12, 11, 21, 10]);
  for (const tab of ["premium", "sale", "latest", "vip", "urgent"] as const) {
    assert.deepEqual(priorityFeed(tab, source, latest, [], interests), priorityFeed(tab, source, latest));
  }
});
