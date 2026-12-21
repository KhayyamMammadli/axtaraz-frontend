import { test } from "node:test";
import assert from "node:assert/strict";
import type { Listing } from "@/features/listings/data";
import { appendPage, priorityFeed } from "./priority-feed";

const feed = (ids: number[], page = 1, lastPage = 1) => ({
  items: ids.map(id => ({ id: String(id) } as Listing)), page, lastPage, total: ids.length,
});
const ids = (rows: Listing[]) => rows.map(item => Number(item.id));
test("all priority tabs leave the remaining listings in newest order with no duplicates", () => {
  const latest = feed([5, 4, 3, 2, 1]);
  for (const tab of ["premium", "vip", "sale", "urgent", "recommended"] as const) {
    assert.deepEqual(ids(priorityFeed(tab, feed([2, 4]), latest).items), [2, 4, 5, 3, 1]);
    assert.deepEqual(ids(priorityFeed(tab, feed([]), latest).items), [5, 4, 3, 2, 1]);
  }
  assert.deepEqual(ids(priorityFeed("latest", feed([2, 4]), latest).items), [5, 4, 3, 2, 1]);
});
test("finish the priority group before chronological continuation, even on duplicate pages", () => {
  const start = feed([2], 1, 2);
  const newest = feed([4, 2], 1, 2);
  const first = priorityFeed("vip", start, newest);
  assert.deepEqual(ids(first.items), [2]);
  assert.deepEqual(first.next, { tab: "vip", page: 2 });
  const group = appendPage(start, feed([2, 4], 2, 2));
  const second = priorityFeed("vip", group, newest);
  assert.deepEqual(second.next, { tab: "latest", page: 2 });
  const last = priorityFeed("vip", group, appendPage(newest, feed([3, 1], 2, 2)));
  assert.deepEqual(ids(last.items), [2, 4, 3, 1]);
  assert.equal(last.next, undefined);
  assert.equal(last.total, 4);
});

test("published business ads follow the selected group and keep their date order in latest", () => {
  const dated = (id: number) => ({ id: String(id), slug: "ad-" + id, publishedAt: `2026-01-0${id}` } as Listing);
  const latest = { ...feed([4, 1]), items: [dated(4), dated(1)] };
  const ads = [dated(3), dated(2), dated(3)];
  assert.deepEqual(ids(priorityFeed("latest", null, latest, ads).items), [4, 3, 2, 1]);
  assert.deepEqual(ids(priorityFeed("premium", feed([5], 1, 2), latest, ads).items), [5]);
  const all = priorityFeed("premium", feed([5]), latest, ads);
  assert.deepEqual(ids(all.items), [5, 4, 3, 2, 1]);
  assert.equal(all.total, 5);
});
