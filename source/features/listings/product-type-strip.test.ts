import assert from "node:assert/strict";
import test from "node:test";
import { toggleFilterValue } from "@/features/filters/filter-selection";
import { matchesDiscovery } from "@/features/search/discovery-filters";
import { listingFilterFields } from "./listing-filter-fields";
import { listingFilterQuery } from "./listing-filter-url";
import { productTypeStrip } from "./product-type-strip";
import { findPostingCategories, postingGroups, postingIndex } from "./category-picker-data";
import art from "./product-type-art.json";

test("appliance links and drawer share a full set with a distinct icon per option", () => {
  for (const categoryId of ["9", "37"]) {
    const { discoveryControls } = listingFilterFields({ categoryId }, [], {});
    const types = productTypeStrip(discoveryControls, {});
    assert.ok(types);
    assert.equal(types.options.length, 34);
    assert.deepEqual(types.options.map(o => o.value), Object.keys(art.appliances));
    assert.equal(new Set(Object.values(art.appliances)).size, 34);
    assert.equal(types.options.find(o => o.value === "7657")?.label, "Aspiratorlar");
    const first = toggleFilterValue({ category: [categoryId], location: ["Bakı"] }, types.field, "7657");
    const both = toggleFilterValue(first, types.field, "3894");
    const query = new URLSearchParams(listingFilterQuery({ categoryId }, "page=3", "Bakı", both, { price: { min: "70", max: "" } }));
    assert.equal(query.get("price_from"), "70");
    assert.equal(query.get("location"), "Bakı");
    assert.equal(query.get("adx_appliance_type"), "7657,3894");
    assert.deepEqual(toggleFilterValue(both, types.field, "3894"), first);
  }
});

test("native product controls preserve labels and hide non-product attributes", () => {
  const size = { key: "adisplay", label: "Ekran", options: ["15"] };
  const type = { key: "aform_105", label: "Texnika növü", options: ["Hamısı", "7657"], valueLabels: { "7657": "Aspiratorlar" } };
  assert.equal(productTypeStrip([size], {}), undefined);
  assert.deepEqual(productTypeStrip([size, type], {})?.options, [{ value: "7657", label: "Aspiratorlar" }]);
});

test("legacy appliance listings use text only when the structured option is absent", () => {
  const filters = { categoryId: "9", attrs: { dx_appliance_type: ["7657"] } };
  assert(matchesDiscovery({ title: "Mətbəx aspiratoru" }, filters));
  assert(!matchesDiscovery({ title: "Aspirator və plitə", formFieldValues: { 105: 3892 } }, filters));
  assert(matchesDiscovery({ title: "Bosch", formFieldValues: { 105: "7657" } }, filters));
});

test("posting search understands products, misspellings and Cyrillic, and never offers a disabled category", () => {
  const allowed = [{ value: "117", label: "Ev / Məişət texnikası" }, { value: "65", label: "Elektronika / Telefonlar" }];
  const index = postingIndex(allowed);
  for (const term of ["aspirator", "soyudcu", "холодильник"]) assert.equal(findPostingCategories(index, term)[0]?.value, "117");
  assert.equal(findPostingCategories(index, "айфон 15")[0]?.value, "65");
  assert.deepEqual(findPostingCategories(index, "avtomobil"), []);
  assert.deepEqual(postingGroups(allowed, []).flatMap(g => g.entries), allowed);
});
