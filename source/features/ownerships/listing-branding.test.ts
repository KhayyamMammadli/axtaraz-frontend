import test from "node:test";
import assert from "node:assert/strict";
import { brandingDeadline, showBrand } from "../listings/listing-services";

test("branding expires at the instant the term ends, independent of the ad", () => {
  const end = brandingDeadline({ status: "active", ends_at: "2027-01-31T13:15:00+04:00" })!;
  assert.equal(end, Date.parse("2027-01-31T09:15:00Z"));
  assert.ok(showBrand(end, end - 1));
  assert.ok(!showBrand(end, end));
  assert.ok(!showBrand(end, end + 1));
  assert.ok(!showBrand(brandingDeadline({status: "expired"}), 1));
  assert.ok(showBrand(brandingDeadline(null), undefined));
});
