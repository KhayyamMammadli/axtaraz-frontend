import assert from "node:assert/strict";
import test from "node:test";
import { comparisonPartner, hasDifference, priceDifference, serviceGroups } from "./package-comparison-data";
import { packageQuotes } from "./package-match";
import { packages } from "./package-fixture.test-data";

test("comparison lists every service once with the features of each plan", () => {
  const plans = packageQuotes(packages, 30);
  const rows = serviceGroups(plans, false).flatMap(group => group.rows);
  assert.deepEqual(rows.map(row => row.label), plans[0].services.map(item => item.name));
  plans.forEach((plan, column) => assert.equal(rows.filter(row => row.values[column] !== false).length, plan.count));
});

test("the alternative is the next tier unless another one is chosen", () => {
  const plans = packageQuotes(packages, 30);
  for (const [index, plan] of plans.entries()) {
    const adjacent = plans[index + 1] ?? plans[index - 1];
    assert.equal(comparisonPartner(plans, plan), adjacent);
    assert.equal(comparisonPartner(plans, plan, plan.slug), adjacent);
    for (const other of plans.filter(item => item !== plan)) assert.equal(comparisonPartner(plans, plan, other.slug), other);
  }
  assert.deepEqual(priceDifference(plans.slice(0, 2), plans[0]).values, ["Seçiminiz", "+40 ₼"]);
});

test("differences keep only rows that differ between the shown plans", () => {
  const plans = packageQuotes(packages, 30);
  for (const left of plans) for (const right of plans) {
    const rows = serviceGroups([left, right], true).flatMap(group => group.rows);
    assert.equal(rows.length > 0, left !== right);
    for (const row of rows) assert.ok(hasDifference(row) || row.features.length > 0);
  }
});
