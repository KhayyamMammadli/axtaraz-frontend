import assert from "node:assert/strict";
import test from "node:test";
import { listingWindow } from "./listing-window";
import { packageQuotes, periods } from "./package-match";
import { readOffer } from "./package-draft";

test("all six packages grant their entire term quota on day one and keep it through checkout preview", () => {
  for (const days of periods) {
    const quotes = packageQuotes(days);
    assert.deepEqual(quotes.map(q => q.ads), [30, 100, 300, 1000, 2500, 5000].map(n => n * days / 30));
    for (const plan of quotes) {
      const offer = readOffer({ initialPlan: plan.slug, initialPeriod: days, offer: "v1" });
      assert.equal(offer?.plan.ads, plan.ads);
      assert.deepEqual(listingWindow(plan, 1, plan.ads), { firstDay: 1, lastDay: 30, brandedThrough: 30, duration: 30, remaining: 0 });
      assert.equal(listingWindow(plan, 1, plan.ads + 1), undefined);
      assert.equal(listingWindow(plan, days, 1)?.lastDay, days + 29);
      assert.equal(listingWindow(plan, days + 1, 1), undefined);
    }
  }
});

test("Plus usage survives day 30 and the final publication has its own full 30 days", () => {
  const plan = packageQuotes(60)[1];
  assert.equal(listingWindow(plan, 31, 1, 200), undefined);
  assert.equal(listingWindow(plan, 31, 2, 199), undefined);
  assert.deepEqual(listingWindow(plan, 60, 1, 199), { firstDay: 60, lastDay: 89, brandedThrough: 60, duration: 30, remaining: 0 });
  for (const n of [0, -1, 1.5, NaN, Infinity]) {
    assert.equal(listingWindow(plan, n, 1), undefined);
    assert.equal(listingWindow(plan, 1, n), undefined);
  }
});

test("a late listing keeps its own term but loses the business prefix on package expiry", () => {
  for (const day of [15, 16, 28, 30]) {
    const batch = listingWindow(packageQuotes(30)[0], day, 1)!;
    assert.equal(batch.brandedThrough, 30);
    assert.equal(batch.lastDay - batch.brandedThrough, day - 1);
  }
});
