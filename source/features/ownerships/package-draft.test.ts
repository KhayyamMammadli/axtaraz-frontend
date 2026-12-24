import test from "node:test";
import assert from "node:assert/strict";
import { readBusinessSelection } from "./business-landing-selection";
import { offerHref, readOffer } from "./package-draft";
import { plans, periods, packageQuotes } from "./package-match";

function parse(href: string) {
  return readOffer(readBusinessSelection(Object.fromEntries(new URL(href,"https://axtar.az").searchParams)));
}
test("all quote combinations keep service IDs and totals through editor and back", () => {
  for (const days of periods) for (const plan of plans) {
    const expected = packageQuotes(days).find(item => item.slug === plan.slug)!;
    const next = parse(offerHref(plan.slug, days) + "&price=1")!;
    assert.equal(next.plan.price, expected.price);
    assert.deepEqual(next.plan.ids, expected.ids);
    assert.deepEqual(parse(next.back), next);
  }
});
test("malformed or unsupported draft parameters cannot select a paid tariff", () => {
  for (const offer of ["v2","v1.7.7","v1.99","v1.0","v1.1e3","v1."]) {
    assert.equal(parse("/?package=plus&period=30&offer=" + offer), undefined);
  }
  assert.equal(parse("/?package=plus&period=30&offer=v1.7.13")?.plan.price,79);
  assert.equal(parse("/?package=plus&period=30&offer=v1")?.plan.price,79);
  assert.equal(parse("/?package=business&period=30"),undefined);
});

test("legacy extras and removals restore the fixed tier without access to extra features", () => {
  for (const code of ["v1.16.a.30", "v1.a.69", "v1.a.78", "v1.a.9", "v1.a.31"]) {
    assert.deepEqual(parse("/?package=start&period=30&offer=" + code), parse(offerHref("start",30)));
  }
  assert.equal(parse("/?package=start&period=30&offer=v1.a.30.30"), undefined);
  const plus = parse("/?package=plus&period=60&offer=v1.20.a.53")!;
  assert.equal(plus.plan.price, 150);
  assert.deepEqual(plus,parse(plus.back));
  assert.deepEqual(plus,parse(offerHref("plus",60)));
});
