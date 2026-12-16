import assert from "node:assert/strict";
import { test } from "node:test";
import { businessShowcase } from "./business-showcase";
import type { ListingProduct } from "@/features/listings/api";

function product(id: number, details: Partial<ListingProduct> = {}): ListingProduct {
  return { id, id_slug: String(id), title: "Elan", price: 80, image: "", ad_type: "offer", ...details };
}

test("the storefront surfaces promoted products before the full inventory without changing it", () => {
  const rows = [product(1), product(2, { level: "premium" }), product(3, { level: "vip" })];
  const selection = businessShowcase(rows);
  assert.equal(selection.promoted, true);
  assert.deepEqual(selection.showcase.map(row => row.id), [2, 3]);
  assert.deepEqual(rows.map(row => row.id), [1, 2, 3]);
  assert.equal(businessShowcase([]).showcase.length, 0);
  assert.equal(businessShowcase([1, 2, 3, 4, 5].map(id => product(id))).showcase.length, 4);
});

test("campaigns require an actual price decrease on a sale listing", () => {
  const products = [
    product(1, { price_before: 90 }), product(2, { price_before: 80 }), product(3, { price_before: 60 }),
    product(4, { price_before: "NaN" }), product(5, { price_before: 150, price: "" }),
    product(6, { price_before: 100, ad_type: "wanted" }), product(7, { price_before: 200, ad_type: "lost" }),
    product(8, { category_id: 165, price_before: 300 }), product(9, { price: "0", price_before: 10 }),
  ];
  assert.deepEqual(businessShowcase(products).discounts.map(item => item.id), [1]);
});

test("promoted cards are pinned before pagination and never repeated on page two", () => {
  const products = Array.from({ length: 16 }, (_, i) => product(i + 1));
  const { inventory } = businessShowcase(products, [16, 13, 16, 98]);
  assert.deepEqual(inventory.slice(0, 2).map(row => row.id), [16, 13]);
  assert.deepEqual(inventory.slice(12).map(row => row.id), [11, 12, 14, 15]);
  assert.equal(new Set(inventory.map(row => row.id)).size, products.length);
  assert.equal(products[0].id, 1);
});
