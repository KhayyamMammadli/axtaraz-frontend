import assert from "node:assert/strict";
import { test } from "node:test";
import { businessSelectionHref, readBusinessSelection } from "./business-landing-selection";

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
