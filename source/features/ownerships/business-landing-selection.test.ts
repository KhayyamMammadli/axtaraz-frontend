import assert from "node:assert/strict";
import { test } from "node:test";
import { businessSelectionHref, exampleQuery, presentationHref, readBusinessSelection, readExampleSelection } from "./business-landing-selection";

test("business creation carries the same package and days through entry, login and back navigation", () => {
  for (const plan of ["start", "business", "premium"]) for (const period of [30, 60, 90, 180]) {
    for (const details of [true, false]) {
      const href = businessSelectionHref(plan, period, details);
      assert.equal(href, "/ownerships/create" + (details ? "/details" : "") + "?package=" + plan + "&period=" + period);
      const parsed = new URL(href, "https://axtar.az");
      assert.deepEqual(readBusinessSelection(Object.fromEntries(parsed.searchParams)), { initialPlan: plan, initialPeriod: period });
    }
  }
});

test("missing, duplicated or malformed query values cannot be used as a redirect", () => {
  for (const params of [
    {}, { package: ["start", "premium"], period: ["90", "60"] },
    { package: "../login", period: "-1" }, { package: "premium&next=/", period: "0" },
    { package: "//example.org", period: "1e2" }, { package: "x".repeat(101), period: "123456" },
  ]) assert.deepEqual(readBusinessSelection(params), { initialPlan: "business", initialPeriod: 30 });
});

test("an example round trip keeps the plan, duration and comparison view", () => {
  for (const comparing of [true, false]) {
    const selected = { initialPlan: "premium", initialPeriod: 90, comparing };
    const back = readExampleSelection(Object.fromEntries(exampleQuery(selected)));
    assert.deepEqual(back, selected);
    assert.equal(presentationHref(back!), "/ownerships/create?package=premium&period=90" + (comparing ? "&compare=1" : ""));
  }
});

test("regular profile links stay ordinary and example returns cannot redirect off site", () => {
  assert.equal(readExampleSelection({ package: "start", period: "60" }), undefined);
  assert.equal(readExampleSelection({ from: ["business-create", "other"] }), undefined);
  const back = readExampleSelection({ from: "business-create", package: "//example.org", period: "0&redirect=1" });
  assert.equal(presentationHref(back!), "/ownerships/create?package=business&period=30");
});
