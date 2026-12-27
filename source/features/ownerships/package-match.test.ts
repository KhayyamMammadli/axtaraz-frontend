import assert from "node:assert/strict";
import test from "node:test";
import { packagePeriods, packageQuotes, packageServices } from "./package-match";
import { packages } from "./package-fixture.test-data";

test("prices, limits and services come from the packages of the API", () => {
  assert.deepEqual(packagePeriods(packages), [30, 90]);
  const quotes = packageQuotes(packages, 30);
  assert.deepEqual(quotes.map(plan => plan.price), [39, 79, 159, 329]);
  assert.deepEqual(quotes.map(plan => plan.ads), [30, 100, 300, 1000]);
  assert.deepEqual(quotes.map(plan => plan.gallery), [15, 30, 50, 70]);
  for (const [index, plan] of quotes.entries()) {
    assert.equal(plan.count, plan.items.length);
    if (index) assert.ok([...quotes[index - 1].ids].every(id => plan.ids.has(id)));
  }
  assert.equal(packageQuotes(packages, 90)[0].price, 97.5);
});

test("a period without a price and an empty catalog give no quotes", () => {
  assert.deepEqual(packageQuotes(packages, 45), []);
  assert.deepEqual(packageQuotes([], 30), []);
});

test("only features some package really has are listed", () => {
  const names = packageServices(packages).flatMap(service => service.members.map(feature => feature.name));
  assert.ok(names.length > 0);
  assert.equal(new Set(names).size, names.length);
  assert.ok(packageServices(packages.slice(0, 1)).length < packageServices(packages).length);
});
