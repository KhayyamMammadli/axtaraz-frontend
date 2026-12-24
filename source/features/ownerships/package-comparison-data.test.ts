import assert from "node:assert/strict";
import test from "node:test";
import { comparisonPartner, hasDifference, priceDifference, serviceGroups } from "./package-comparison-data";
import { directions, features, packageQuotes, periods, services } from "./package-match";

test("comparison covers the catalog once, including the actual features in each plan", () => {
  const plans = packageQuotes(30);
  const groups = serviceGroups(plans, false);
  assert.deepEqual(groups.map(group => group.title), directions);
  const rows = groups.flatMap(group => group.rows);
  assert.deepEqual(rows.map(row => row.label), services.map(item => item.name));
  assert.equal(rows.reduce((sum, row) => sum + (row.features.length || 1), 0), features.length);
  plans.forEach((plan, column) => {
    assert.equal(rows.filter(row => row.values[column] !== false).length, plan.count);
    for (const row of rows) {
      row.features.forEach((feature, index) => {
        const id = services[row.position - 1].ids[index];
        assert.equal(feature.values[column], plan.ids.has(id));
      });
    }
  });
});

test("the alternative is a distinct tier and follows the selected term", () => {
  for (const days of periods) {
    const plans = packageQuotes(days);
    for (const [index, plan] of plans.entries()) {
      const adjacent = plans[index + 1] ?? plans[index - 1];
      assert.equal(comparisonPartner(plans, plan), adjacent);
      assert.equal(comparisonPartner(plans, plan, plan.slug), adjacent);
      for (const other of plans.filter(item => item !== plan)) {
        assert.equal(comparisonPartner(plans, plan, other.slug), other);
        const delta = other.price - plan.price;
        assert.deepEqual(priceDifference([plan, other], plan).values, ["Seçiminiz", (delta > 0 ? "+" : "") + delta + " ₼"]);
      }
    }
  }
});

test("differences are computed only for displayed plans, including individual functions", () => {
  const plans = packageQuotes(30);
  for (const left of plans) for (const right of plans) {
    const groups = serviceGroups([left, right], true);
    const rows = groups.flatMap(group => group.rows);
    assert.equal(rows.length > 0, left !== right);
    assert.ok(groups.every(group => group.rows.length > 0));
    for (const row of rows) {
      assert.ok(hasDifference(row) || row.features.length > 0);
      assert.ok(row.features.every(hasDifference));
    }
  }
});
