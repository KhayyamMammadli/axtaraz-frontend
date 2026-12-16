import assert from "node:assert/strict";
import { test } from "node:test";
import { completeInventory } from "./complete-inventory";
import { getListingResults } from "./listing-results";
import { searchPublicInventory } from "./public-search";

test("1,000 listings · only the last listing matches Bakı and the filter count agrees", async t => {
  const calls: number[] = [];
  t.mock.method(globalThis, "fetch", async (input: string | URL) => {
    const url = new URL(input);
    if (url.pathname.endsWith("/places/cities")) return Response.json({
      success: true, data: [{ id: 1, title: "Bakı" }, { id: 2, title: "Gəncə" }],
    });
    const page = Number(url.searchParams.get("page"));
    calls.push(page);
    const data = Array.from({ length: page === 17 ? 40 : 60 }, (_, i) => {
      const id = (page - 1) * 60 + i + 1;
      return { id, title: "Operator " + id, id_slug: "test-" + id, city_id: id === 1000 ? 1 : 2,
        description: id === 1000 ? "Traktor" : "", ownership_id: null, category_id: 901, price: id };
    });
    return Response.json({ success: true, data, meta: { total: 1000, last_page: 17 } });
  });
  const filters = { categoryId: "901", sellerType: "individual" as const };
  for (const countOnly of [false, true]) {
    const result = await getListingResults("", filters, ["Bakı"], { countOnly });
    assert.equal(result.count, 1);
    assert.deepEqual(result.items.map(item => item.id), countOnly ? [] : ["1000"]);
    assert.deepEqual(calls.splice(0), Array.from({ length: 17 }, (_, i) => i + 1));
  }
  const all = await getListingResults("", filters, []);
  assert.equal(all.count, 1000);
  assert.equal(new Set(all.items.map(item => item.id)).size, 1000);
  assert.deepEqual((await searchPublicInventory("traktor", {}))?.map(item => item.id), [1000]);
});

test("ordered scan bounds concurrency, rejects incomplete pages and stops after cancellation", async () => {
  let active = 0, peak = 0;
  const read = async (id: number) => {
    peak = Math.max(peak, ++active);
    await new Promise(resolve => setTimeout(resolve, id % 3));
    active--;
    return { items: [{ id }], total: 18, lastPage: 18 };
  };
  const rows = await completeInventory(read, 1);
  assert.deepEqual(rows?.map(item => item.id), Array.from({ length: 18 }, (_, i) => i + 1));
  assert.equal(peak, 4);
  assert.equal(await completeInventory(p => read(p === 6 ? 5 : p), 1), null);
  assert.equal(await completeInventory(async p => ({ ...await read(p), total: p === 7 ? 19 : 18 }), 1), null);
  const abort = new AbortController();
  const calls: number[] = [];
  await assert.rejects(completeInventory(async p => {
    calls.push(p);
    if (p === 5) abort.abort();
    return read(p);
  }, 1, abort.signal), { name: "AbortError" });
  assert.deepEqual(calls, [1, 2, 3, 4, 5]);
});
