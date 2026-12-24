import assert from "node:assert/strict";
import { test } from "node:test";
import { enabledFeatures, includesBenefit } from "./business-plans";
import { businessWebsite, offersSubdomain } from "./subdomain-policy";
import type { BusinessPackage } from "../payments/api";

test("only Premium and Enterprise advertise custom subdomains, even for inherited server features", () => {
  for (const slug of ["start", "plus", "pro", "business", "premium", "enterprise"]) {
    const plan = { slug, features: [{ key: "subdomain", value_type: "boolean", value: "1" }] } as BusinessPackage;
    const allowed = ["premium", "enterprise"].includes(slug);
    assert.equal(offersSubdomain(slug.toUpperCase()), allowed);
    assert.equal(enabledFeatures(plan).length, Number(allowed));
    assert.equal(includesBenefit(plan, plan.features[0]), allowed);
  }
});

test("an inactive or lower plan hides the storefront, retaining an independent website", () => {
  const pack = { status: "active", title: "Premium", id: 3, ends_at: null };
  const record = { package: pack, url: "https://shop.axtar.az" };
  assert.equal(businessWebsite(record), record.url);
  assert.equal(businessWebsite({ ...record, package: { ...pack, ends_at: "2021-01-01" } }), undefined);
  assert.equal(businessWebsite({ ...record, package: { ...pack, title: "Start" } }), undefined);
  assert.equal(businessWebsite({ ...record, package: null, website: "https://example.org" }), "https://example.org");
});
