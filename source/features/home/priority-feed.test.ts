import { test } from "node:test";
import assert from "node:assert/strict";
import type { Listing } from "@/features/listings/data";
import { appendPage, priorityFeed } from "./priority-feed";

const feed = (ids: number[], page = 1, lastPage = 1) => ({
  items: ids.map(id => ({ id: String(id) } as Listing)), page, lastPage, total: ids.length,
});
const ids = (rows: Listing[]) => rows.map(item => Number(item.id));
test("level tabs show only what the API gives: no mixed tail of the latest ads", () => {
  const latest = feed([5, 4, 3, 2, 1]);
  for (const tab of ["premium", "vip", "urgent"] as const) {
    const more = priorityFeed(tab, feed([2, 4], 1, 2), latest);
    assert.deepEqual(ids(more.items), [2, 4]);
    assert.deepEqual(more.next, { tab, page: 2 });
    const end = priorityFeed(tab, feed([2, 4], 2, 2), feed([5, 4], 1, 3));
    assert.deepEqual(ids(end.items), [2, 4]);
    assert.equal(end.next, undefined);
    assert.equal(end.total, 2);
  }
});
test("sale and recommended leave the remaining listings in newest order with no duplicates", () => {
  const latest = feed([5, 4, 3, 2, 1]);
  for (const tab of ["sale", "recommended"] as const) {
    assert.deepEqual(ids(priorityFeed(tab, feed([2, 4]), latest).items), [2, 4, 5, 3, 1]);
    assert.deepEqual(ids(priorityFeed(tab, feed([]), latest).items), [5, 4, 3, 2, 1]);
  }
  assert.deepEqual(ids(priorityFeed("latest", feed([2, 4]), latest).items), [5, 4, 3, 2, 1]);
});
test("finish the priority group before chronological continuation, even on duplicate pages", () => {
  const start = feed([2], 1, 2);
  const newest = feed([4, 2], 1, 2);
  const first = priorityFeed("sale", start, newest);
  assert.deepEqual(ids(first.items), [2]);
  assert.deepEqual(first.next, { tab: "sale", page: 2 });
  const group = appendPage(start, feed([2, 4], 2, 2));
  const second = priorityFeed("sale", group, newest);
  assert.deepEqual(second.next, { tab: "latest", page: 2 });
  const last = priorityFeed("sale", group, appendPage(newest, feed([3, 1], 2, 2)));
  assert.deepEqual(ids(last.items), [2, 4, 3, 1]);
  assert.equal(last.next, undefined);
  assert.equal(last.total, 4);
});

test("published business ads follow the selected group and keep their date order in latest", () => {
  const dated = (id: number) => ({ id: String(id), slug: "ad-" + id, publishedAt: `2026-01-0${id}` } as Listing);
  const latest = { ...feed([4, 1]), items: [dated(4), dated(1)] };
  const ads = [dated(3), dated(2), dated(3)];
  assert.deepEqual(ids(priorityFeed("latest", null, latest, ads).items), [4, 3, 2, 1]);
  assert.deepEqual(ids(priorityFeed("sale", feed([5], 1, 2), latest, ads).items), [5]);
  const all = priorityFeed("sale", feed([5]), latest, ads);
  assert.deepEqual(ids(all.items), [5, 4, 3, 2, 1]);
  assert.equal(all.total, 5);
});
