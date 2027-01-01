import assert from "node:assert/strict";
import test from "node:test";
import { sampleCatalog } from "@/features/search/sample-catalog";
import { getLocalSamples } from "@/features/search/local-samples";
import { sampleSeller, sampleSellerInventory } from "./sample-seller";

test("all local ads and discount previews have an isolated seller and a working inventory link", async () => {
  const catalog = await sampleCatalog();
  assert.equal(catalog.length, getLocalSamples().length + 4);
  assert.equal(new Set(catalog.map(item => item.id)).size, catalog.length);
  const groups = new Map<number, string>();
  for (const item of catalog) {
    const { seller, products, business } = sampleSeller(item, catalog);
    assert.ok(seller.id < 0);
    assert.equal(business, item.sellerType === "business");
    assert.equal(item.href, "/sample-ad/" + item.slug);
    assert.equal(seller.href, "/seller/" + item.slug);
    const group = item.parentId + "/" + item.sellerType;
    if (groups.has(seller.id)) assert.equal(groups.get(seller.id), group);
    groups.set(seller.id, group);
    assert.equal(seller.listingCount, products.length);
    assert.ok(products.every(row => row.parentId === item.parentId && row.sellerType === item.sellerType));
    const first = sampleSellerInventory(item.slug, catalog, "", 1);
    assert.equal(first?.products[0], item);
    assert.equal(first?.hasMore, products.length > 8);
  }
  assert.equal(sampleSellerInventory("999", catalog, "", 1), null);
});

test("a sample seller's paginated results include every listing once", async () => {
  const catalog = await sampleCatalog();
  const item = catalog.find(row => row.slug === "sample-65-2")!;
  const { products } = sampleSeller(item, catalog);
  const found = new Set<string>();
  for (let page = 1; page <= Math.ceil(products.length / 8); page++) {
    const result = sampleSellerInventory(item.slug, catalog, "", page)!;
    for (const row of result.products) {
      assert.ok(!found.has(row.slug));
      found.add(row.slug);
    }
  }
  assert.deepEqual(found, new Set(products.map(row => row.slug)));
});
