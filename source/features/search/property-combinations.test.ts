import assert from "node:assert/strict";
import { test } from "node:test";
import type { Listing } from "@/features/listings/data";
import { filtersToQuery, parseFilters, searchParamsRecord } from "./filter-url";
import { propertyMatches, selectedPropertyFilters } from "./property-filter-values";
import { isJobCategory, priceRangeError } from "./price-range";

const base = { title: "Mənzil", slug: "menzil", image: "", price: "500 ₼", location: "Bakı", age: "Bu gün" };
const homes: Listing[] = (["wanted", "offer"] as const).flatMap(adType =>
  ["3722", "3724"].map(operation => ({
    ...base, id: adType + operation, adType, formFieldValues: { 69: operation },
  })));

test("independent intent and transaction groups survive navigation and preserve both selections", () => {
  for (const intent of ["wanted", "offer", "offer,wanted"]) {
    for (const operation of ["3722", "3724", "3722,3724"]) {
      const filters = parseFilters({ category: "79", aproperty_intent: intent.split(","), a69: operation });
      const params = new URLSearchParams(filtersToQuery(new URLSearchParams(), filters));
      assert.equal(params.get("a69"), operation);
      assert.equal(params.get("aproperty_intent"), intent);
      const selected = selectedPropertyFilters(parseFilters(searchParamsRecord(params)));
      assert.deepEqual(homes.filter(item => propertyMatches(item, selected)),
        homes.filter(item => intent.includes(item.adType!) && operation.includes(String(item.formFieldValues![69]))));
    }
  }
});

test("rent-only choices survive adding sale and clear when rental is deselected", () => {
  assert.deepEqual(parseFilters({ category: "79", adx_topic: "rooms" }).attrs, { dx_topic: ["rooms"] });
  assert.equal(parseFilters({ category: "79", adx_topic: "rooms", a69: "3722" }).attrs?.dx_topic, undefined);
  const rental = { category: "79", a70: "daily", afurnished: "yes" };
  const both = parseFilters({ ...rental, a69: ["3724", "3722"] });
  assert.deepEqual(both.attrs?.[70], ["daily"]);
  assert.deepEqual(both.attrs?.furnished, ["yes"]);
  assert.deepEqual(parseFilters({ ...rental, a69: "3722" }).attrs, { 69: ["3722"] });
});

test("job filters keep numeric bounds and use salary language only for job categories", () => {
  for (const id of ["18", "165", "166"]) assert(isJobCategory(id));
  assert(!isJobCategory("79"));
  assert.match(priceRangeError({ min: "850", max: "650" }, "Maaş")!, /maaş/);
  assert.match(priceRangeError({ min: "850", max: "650" })!, /qiymət/);
  const jobs = parseFilters({ category: "165", price_from: "850", aform_140: "8263" });
  assert.equal(jobs.priceFrom, "850");
  assert.deepEqual(jobs.attrs?.form_140, ["8263"]);
});
