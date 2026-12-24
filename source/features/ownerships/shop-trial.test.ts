import { test } from "node:test";
import assert from "node:assert/strict";
import { strFromU8, unzipSync } from "fflate";
import { basketIssue, basketTotal, bulkChange, emptyShop, exampleProducts, fromListings, pay, quantity, refund, refreshBasket,
  reportRows, reviewImport, translated } from "./shop-trial";
import { emptyTrial, examples, reserve, transition } from "./reservation-trial";
import { workbook } from "./shop-excel";
import type { Listing } from "../listings/data";

const shop = { ...emptyShop, products: exampleProducts };
const now = Date.parse("2026-05-01T12:00Z");
test("only priced offers become draft inventory and their availability must be supplied", () => {
  const offer = { id: "123", title: "Qələm", priceAmount: 2 } as Listing;
  const result = fromListings([offer, offer, { ...offer, id: "2", adType: "wanted" }, { ...offer, id: "3", priceAmount: 0 }]);
  assert.equal(result.length, 1);
  assert.equal(result[0].price, 200);
  assert.equal(result[0].stock, 0);
});

test("Excel review detects duplicates, blank names, invalid amounts and broken quantities", () => {
  const rows = reviewImport([
    ["b12", " X ", "1,10", "8"], ["B12", "Y", "1", "2"], ["a101", "ABC", "3", "0"],
    ["C", "", "2.555", "-2"], ["D", "Qələm", "1e3", "1.1"],
  ].map((cells, i) => ({ line: i + 2, cells })), shop.products);
  assert.deepEqual(rows.map(r => r.errors.length), [0, 1, 1, 3, 2]);
  assert.deepEqual(rows[0].product, { sku: "B12", title: "X", price: 110, stock: 8 });
});
test("Excel outputs text as plain text, never a formula", () => {
  const files = unzipSync(workbook([["=SUM(A1:A2)", "A&B <test>", 1.5]]));
  const xml = strFromU8(files["xl/worksheets/sheet1.xml"]);
  assert.ok(xml.includes("A&amp;B &lt;test&gt;") && xml.includes("<v>1.5</v>") && !xml.includes("<f>"));
});
test("bulk changes preview only selected items and leave original inventory untouched", () => {
  const next = bulkChange(shop.products, ["A101"], "discount", "10")!;
  assert.equal(next[0].price, 1620);
  assert.equal(shop.products[0].price, 1800);
  assert.equal(next[1], shop.products[1]);
  assert.equal(bulkChange(shop.products, ["A101"], "price", "0"), undefined);
  assert.equal(bulkChange(shop.products, ["A101"], "discount", "100"), undefined);
  assert.equal(bulkChange(shop.products, ["A101"], "stock", "2.5"), undefined);
});
test("cart rechecks inventory, price and availability before any charge", () => {
  const full = quantity(shop, "A101", 8);
  assert.equal(quantity(full, "A101", 9), full);
  assert.equal(quantity(full, "A101", 1.5), full);
  const changed = { ...full, products: bulkChange(shop.products, ["A101"], "price", "12.15")! };
  assert.ok(basketIssue(changed));
  assert.equal(pay(changed, now), changed);
  assert.equal(basketTotal(refreshBasket(changed).cart), 9720);
  const reduced = { ...full, products: bulkChange(shop.products, ["A101"], "stock", "2")! };
  assert.equal(pay(reduced, now), reduced);
  assert.equal(refreshBasket(reduced).cart[0].count, 2);
  assert.deepEqual(refreshBasket({ ...full, products: [] }).cart, []);
});
test("payment and full refund can be applied only once, including across two reporting days", () => {
  const ready = quantity(quantity(shop, "A101", 2), "A103", 3);
  const paid = pay(ready, now);
  assert.equal(paid.products[0].stock, 6);
  assert.equal(paid.products[2].stock, 0);
  assert.equal(paid.sales[0].total, 7350);
  assert.equal(pay(paid, now), paid);
  const returned = refund(paid, 1, now + 86400000);
  assert.deepEqual(returned.products, shop.products);
  assert.equal(refund(returned, 1, now + 86400000), returned);
  assert.deepEqual(reportRows(emptyTrial, returned).map(r => [r.date, r.amount]), [["2026-05-02", -7350], ["2026-05-01", 7350]]);
});
test("owner report counts only completed bookings plus product revenue, without customer names", () => {
  const pending = reserve(examples(now), { slot: 2, count: 1, name: "Private", code: "" }, now);
  if (typeof pending === "string") assert.fail(pending);
  const paid = pay(quantity(shop, "A101", 1), now);
  const done = transition(transition(pending, 1, "accepted", now), 1, "done", now);
  assert.equal(reportRows(pending, paid).reduce((sum, r) => sum + r.amount, 0), 1800);
  assert.equal(reportRows(done, paid).reduce((sum, r) => sum + r.amount, 0), 6800);
  assert.ok(!JSON.stringify(reportRows(done, paid)).includes("Private"));
});
test("missing translated fields use Azerbaijani without changing the original", () => {
  const source = { title: "Biznes", slogan: "Sloqan", description: "Haqqımızda", address: "Bakı" };
  assert.deepEqual(translated(source, { title: " Business ", description: " " }), { ...source, title: "Business" });
  assert.equal(source.title, "Biznes");
});
