import assert from "node:assert/strict";
import { test } from "node:test";
import { filterBusinessInventory } from "./business-inventory";
import { getOwnershipOffers } from "./api";

const product = (id: number) => ({
  id, ownership_id: 9, title: "Elan " + id, id_slug: "elan-" + id, image: "", price: 40,
  status: "active", ad_type: "offer", category_id: 42, view_count: 1,
});

test("profile batches append 50 offers, keeping earlier IDs and capped page links", () => {
  const rows = Array.from({ length: 103 }, (_, i) => product(i + 1));
  for (const [page, expectedPage, count] of [[1,1,50],[2,2,100],[3,3,103],[9,3,103],[0,1,50],[-1,1,50],[1.5,1,50]]) {
    const result = filterBusinessInventory(rows, { page, query: "" });
    assert.equal(result.page, expectedPage);
    assert.equal(result.lastPage, 3);
    assert.equal(result.total, 103);
    assert.deepEqual(result.items, rows.slice(0, count));
    assert.equal(result.categoryCounts.get(42), 103);
  }
  const boundary = filterBusinessInventory(rows.slice(0,50), {page: 2, query: ""});
  assert.equal(boundary.lastPage, 1);
  assert.equal(boundary.items.length, 50);
});

test("business filters run before batching and a narrower query clamps the previous page", () => {
  const rows = Array.from({ length: 121 }, (_, i) => ({
    ...product(i + 1), category_id: i % 2 ? 18 : 42,
    title: i === 120 ? "Piano" : "Gitara",
  }));
  rows.push({...product(122), status: "inactive", title: "Piano"});
  const first = filterBusinessInventory(rows, { page: 1, query: "", categoryIds: [42] });
  const more = filterBusinessInventory(rows, { page: 2, query: "", categoryIds: [42] });
  assert.equal(first.total, 61);
  assert.equal(first.items.length, 50);
  assert.deepEqual(more.items.slice(0, 50), first.items);
  assert.equal(more.items.at(-1)?.id, 121);
  const narrow = filterBusinessInventory(rows, { page: 2, query: "Piano", categoryIds: [42] });
  assert.equal(narrow.page, 1);
  assert.deepEqual(narrow.items.map(item => item.id), [121]);
  const empty = filterBusinessInventory(rows, { page: 3, query: "Piano", categoryIds: [18] });
  assert.deepEqual([empty.page, empty.lastPage, empty.total], [1, 1, 0]);
  assert.deepEqual(empty.items, []);
});

test("profile batches retain showcase order, deduplicate overlapping inventory and avoid individual detail requests", async t => {
  const rows = Array.from({ length: 101 }, (_, i) => product(i + 1));
  const requests: string[] = [];
  t.mock.method(globalThis, "fetch", async (input: string) => {
    const url = new URL(input);
    requests.push(url.pathname);
    if (url.pathname.endsWith("/ownerships/9")) return Response.json({id: 9, title: "Biznes"});
    const page = Number(url.searchParams.get("page"));
    return Response.json({
      success: true, data: page === 1 ? rows.slice(0,60) : rows.slice(59),
      meta: { total: rows.length, last_page: 2, per_page: 60 },
    });
  });
  const first = await getOwnershipOffers(9, { page: 1, query: "" }, [101, 75]);
  const second = await getOwnershipOffers(9, { page: 2, query: "" }, [101, 75]);
  const last = await getOwnershipOffers(9, { page: 3, query: "" }, [101, 75]);
  assert.deepEqual(first.items.slice(0,2).map(row=>row.id), ["101","75"]);
  assert.deepEqual(first.items,second.items.slice(0,50));
  assert.deepEqual(second.items,last.items.slice(0,100));
  assert.equal(new Set(last.items.map(row=>row.id)).size, 101);
  assert.equal(last.items.length,101);
  assert.equal(first.listingViews, 101);
  assert.equal(first.contacts.length, last.contacts.length);
  assert.equal(requests.filter(path=>path.endsWith("/ownerships/9/products")).length, 6);
  assert.ok(requests.every(path => /\/ownerships\/9(\/products)?$/.test(path)));
});

test("profile search ranks matching products before parts without changing the default showcase", () => {
  const rows = [{ ...product(1), title: "Toyota Prius əyləc diski" }, { ...product(2), title: "Toyota Prius, 2014" }];
  const search = (query: string) => filterBusinessInventory(rows, { page: 1, query }).items;
  assert.deepEqual(search(""), rows);
  assert.deepEqual(search("Toyota Prius"), [rows[1], rows[0]]);
  assert.deepEqual(search("Toyota Prius əyləc"), [rows[0]]);
});
