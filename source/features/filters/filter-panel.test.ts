import assert from "node:assert/strict";
import { test } from "node:test";
import { filterPanel, quickRangeReset, rangeError, rangeText, type FilterConfig, type FilterField } from "./filter-panel";

const floor: FilterField = {
  key: "rfloor", label: "Mərtəbə", options: [], type: "range", rangeChoicesKey: "afloor_position",
  integerRange: true, rangeMinimum: 1, rangeMaximum: 70,
};

test("changing a quick range clears the draft first, including any linked choices", () => {
  const applied = { values: { afloor_position: ["not-last"] }, ranges: { rfloor: { min: "3", max: "" } } };
  const changed = { ...applied, values: { afloor_position: ["only-last"] } };
  assert.equal(quickRangeReset(floor, applied, applied).removesAppliedRange, true);
  assert.equal(quickRangeReset(floor, applied, changed).rangeResetLabel, "Təmizlə");
  assert.equal(quickRangeReset(floor, applied, { values: {}, ranges: {} }).removesAppliedRange, true);
  const blank = { values: {}, ranges: {} };
  assert.equal(quickRangeReset(floor, blank, blank).rangeResetLabel, undefined);
});

test("draft errors stay visible across groups without changing applied chips, sorting or category", () => {
  const config: FilterConfig = {
    fields: [
      { key: "sort", label: "Çeşidlə", options: ["newest"] },
      { key: "category", label: "Kateqoriya", options: ["31"] },
      { key: "location", label: "Bölgə", options: ["Bakı", "Gəncə"] },
      floor, { key: "afloor_position", label: "Mövqe", options: ["not-last"] },
    ],
    mobileListings: { scopeKey: "category", sortInResults: true },
    advancedDrawer: { label: "Əlavə", keys: new Set(["rfloor"]) },
  };
  const applied = { values: { sort: ["newest"], category: ["31"], location: ["Bakı", "Gəncə"] }, ranges: {} };
  const draft = { values: { afloor_position: ["not-last"] }, ranges: { rfloor: { min: "4", max: "3" } } };
  const main = filterPanel(config, applied, draft, false);
  assert.equal(main.activeFilterCount, 1);
  assert.deepEqual(main.selectedValues.map(entry => entry.value), ["Bakı", "Gəncə"]);
  assert.deepEqual(main.scopedValues, { category: ["31"] });
  assert.deepEqual(main.advancedFields.map(field => field.key), ["rfloor"]);
  assert.equal(main.primaryFields.some(field => field.key === "afloor_position"), false);
  assert.equal(main.advancedCount, 1);
  assert.equal(main.hasHiddenRangeError, true);
  assert.equal(filterPanel(config, applied, draft, true).hasHiddenRangeError, false);
});

test("integer limits, decimal syntax and rental price units remain distinct", () => {
  for (const value of ["0", "71", "3.2", "3,2"]) assert.ok(rangeError(floor, { min: value, max: "" }));
  assert.equal(rangeError(floor, { min: "1", max: "70" }), undefined);
  const price: FilterField = { key: "price", label: "Qiymət", options: [], type: "price" };
  assert.equal(rangeText(price, { min: "5.5", max: "" }, { a70: ["daily"] }), "Minimum 5,5 ₼/gün");
});
