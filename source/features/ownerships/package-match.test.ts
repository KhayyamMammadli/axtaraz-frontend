import { advertisingEstimate } from "./package-pricing";
import assert from "node:assert/strict";
import test from "node:test";
import { packageDifference, bestPackage, directions, features, packageQuotes, periods, services } from "./package-match";

test("each service has a positive fixed whole-manat price in each eligible package", () => {
  assert.equal(directions.length, 6);
  assert.equal(services.length, 45);
  assert.equal(features.length, 81);
  assert.deepEqual(services.flatMap(s => s.ids).sort((a,b)=>a-b), features.map(s => s.id));
  assert.equal(services.filter(s => s.levels).length, 10);
  assert.equal(services.filter(s => s.ids.length === 1).length, 25);
  for (const days of periods) {
    const full = packageQuotes(days);
    for (const plan of full) {
      assert.equal(plan.price, plan.total);
      assert.equal(plan.ids.has(69), plan.tier >= 4);
      for (const service of plan.items) {
        const share = plan.prices.get(service.id)!;
        assert.ok(Number.isInteger(share) && share > 0);
        assert.ok(service.members.every(feature => plan.ids.has(feature.id)));
      }
    }
  }
});

test("monthly tariffs and Plus service shares are fixed", () => {
  const plans = packageQuotes(30);
  assert.deepEqual(plans.map(p => p.price), [39,79,159,329,689,909]);
  assert.equal(plans[1].prices.get(12), 4);
  assert.equal(plans[1].prices.get(7), 12);
});

test("all six packages can be recommended, respecting maximum volume", () => {
  for (const days of periods) {
    const plans = packageQuotes(days);
    plans.forEach((plan, i) => {
      assert.equal(bestPackage(plans, 0, plan.ads, [])?.tier, i);
    });
    assert.equal(bestPackage(plans, 0, plans.at(-1)!.ads + 1, []), undefined);
    assert.equal(bestPackage(plans, 1, 0, [])?.tier, 1);
    assert.equal(bestPackage(plans, 2, 0, [69])?.tier, 4);
    assert.equal(bestPackage(plans, 3, 0, [69,78])?.tier, 5);
  }
});

test("upgrades replace lower rates and respect feature access at each tier", () => {
  const quotes = packageQuotes(30);
  assert.deepEqual(quotes.map(q => q.count), [8,17,31,39,44,45]);
  assert.deepEqual(quotes.map(q => q.ids.size), [19,35,58,68,74,81]);
  for (const [i, quote] of quotes.entries()) {
    const rate = (id: number) => quote.items.find(s => s.id === id)?.rate;
    assert.equal(rate(19), [5,5,19,19,19,19][i]);
    assert.equal(rate(74), [undefined,undefined,undefined,undefined,69,69][i]);
    assert.equal(rate(79), i === 5 ? 263 : undefined);
    assert.equal(rate(70), [undefined,undefined,undefined,undefined,89,159][i]);
    assert.equal(rate(30), i > 0 ? 9 : undefined);
    assert.equal(quote.items.find(s => s.id === 20)?.members.length ?? 0, [0,2,4,4,4,4][i]);
  }
});

test("regrouping support preserves the six fixed monthly tariffs and does not reprice Enterprise", () => {
  const original = [49, 99, 199, 399, 799, 1199];
  for (const plan of packageQuotes(30)) {
    const base = plan.eligible.reduce((n, f) => n + f.price, 0);
    const grouped = plan.items.reduce((n, item) => n + item.rate, 0);
    const price = plan.slug === "enterprise" ? 909 : Math.round((original[plan.tier] * grouped / base + 1) / 10) * 10 - 1;
    assert.equal(plan.total, price);
    assert.equal(plan.items.reduce((sum, item) => sum + plan.prices.get(item.id)!, plan.base), plan.total);
  }
});

test("a larger plan never undercuts a smaller one for any common subset", () => {
  for (const days of periods) {
    const quotes = packageQuotes(days);
    for (const [tier, plan] of quotes.entries()) {
      const lower = quotes[tier - 1];
      if (!lower) continue;
      assert.ok(plan.base > lower.base);
      for (const [id, cost] of lower.prices) {
        assert.ok(plan.prices.get(id)! >= cost);
      }
    }
  }
});

test("every quote costs at most the shorter term's daily rate", () => {
  for (let i = 1; i < periods.length; i++) {
    const shorter = packageQuotes(periods[i-1]);
    for (const p of packageQuotes(periods[i])) {
      const prev = shorter[p.tier];
      const diff = (a: number,b: number) => a * prev.days - b * p.days;
      let worst = diff(p.base, prev.base);
      for (const [id, amount] of p.prices) worst += Math.max(0, diff(amount,prev.prices.get(id)!));
      assert.ok(worst <= 0);
    }
  }
});

test("every adjacent comparison accounts for each manat", () => {
  for (const days of periods) {
    const plans = packageQuotes(days);
    for (let i = 1; i < plans.length; i++) {
      const lower = plans[i-1];
      const higher = plans[i];
      const gap = packageDifference(lower, higher);
      assert.equal(gap.changes.reduce((n, item) => n + item.amount, gap.capacity), gap.difference);
      assert.ok(gap.changes.every(item => item.amount > 0));
    }
  }
});

test("every package has a fixed service list across all terms", () => {
  const monthly = packageQuotes(30);
  for (const days of periods) for (const plan of packageQuotes(days)) {
    assert.deepEqual(plan.ids, monthly[plan.tier].ids);
    assert.equal(plan.price, plan.total);
    assert.equal(plan.count, plan.items.length);
    assert.deepEqual(plan.items.map(s => s.position), Array.from({ length: plan.count }, (_, i) => i+1));
    assert.deepEqual(plan.items.map(s => s.id), monthly[plan.tier].items.map(s => s.id));
  }
});

test("term savings never reduce advertising credit for any package", () => {
  const monthly = packageQuotes(30);
  for (const days of periods) {
    const quotes = packageQuotes(days);
    for (const plan of quotes) {
      assert.equal(plan.credit, monthly[plan.tier].price * days / 30);
      assert.equal(plan.price, Math.round(plan.credit * (100 - plan.discount) / 100));
    }
  }
  assert.deepEqual(periods.map(days => packageQuotes(days).slice(4).map(p => p.discount)),
    [[0, 0], [11, 14], [17, 21], [25, 27]]);
});

test("the first ad, a split payment and a depleted wallet all use the same discounted price", () => {
  for (const [balance, spend, discount, discounted, debit, remaining, payable] of [
    [39, 10, 12, 8.8, 8.8, 30.2, 0],
    [39, 139, 12, 122.32, 39, 0, 83.32],
    [0, 10, 38, 6.2, 0, 0, 6.2],
    [6.2, 10, 38, 6.2, 6.2, 0, 0],
    [0.2, 1.5, 33, 1.01, 0.2, 0, 0.81],
    [4134, 0, 33, 0, 0, 4134, 0],
  ]) {
    assert.deepEqual(advertisingEstimate(balance, spend, discount), { discounted, debit, remaining, payable });
  }
});
