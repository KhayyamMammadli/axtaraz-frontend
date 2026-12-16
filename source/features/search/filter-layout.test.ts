import assert from "node:assert/strict";
import { test } from "node:test";
import { fieldIsVisible, orderedDrawerFields, pruneDependentFilters } from "@/features/filters/filter-selection";
import type { FilterField } from "@/features/filters/search-filters";
import { getPropertyFilterFields, getPropertyFilterLayout } from "./property-filter-fields";
import { getTransportFilterFields } from "./transport-filter-fields";

function control(key: string): FilterField {
  return { key, label: key, options: [] };
}

test("the primary group skips absent controls and preserves every remaining filter exactly once", () => {
  const controls = ["sort", "category", "price", "model", "year", "make", "mileage", "fuel", "location", "gearbox"].map(control);
  const model = controls.find(field => field.key === "model")!;
  model.visibleWhen = { key: "make" };
  const order = orderedDrawerFields(controls, ["make", undefined, "model", "price", "year", "mileage", "make", "unknown", "location", "fuel"]);
  assert.deepEqual(order.fields.map(field => field.key), ["make", "model", "price", "year", "mileage", "location", "fuel", "gearbox"]);
  assert.deepEqual([...order.secondary], ["fuel", "gearbox"]);
  assert.deepEqual(order.fields.filter(field => !order.secondary.has(field.key) && fieldIsVisible(field, {}))
    .map(field => field.key), ["make", "price", "year", "mileage", "location"]);
});

test("property categories never lose location or price to lower priority filters", () => {
  for (const category of ["3", "31", "79", "80", "81", "82", "83", "84"]) {
    const property = getPropertyFilterFields(category);
    const fields: FilterField[] = property.map(field => ({
      ...control((field.options ? "a" : "r") + field.id),
      visibleWhen: field.requires && { key: "a" + field.requires.id, value: field.requires.value },
    }));
    const layout = getPropertyFilterLayout(category)!;
    const preferred = [...layout.primary];
    if (category === "81") preferred.splice(1, 0, "adx_land_use", "adx_land_transaction");
    fields.push(control("price"), control("location"), control("seller"), control("adx_land_use"), control("adx_land_transaction"));
    const { fields: grouped, secondary } = orderedDrawerFields(fields, preferred);
    const primary = grouped.filter(field => !secondary.has(field.key));
    assert(primary.some(field => field.key === "price"), category);
    if (category !== "84") assert(primary.some(field => field.key === "location"), category);
    assert(primary.filter(field => fieldIsVisible(field, {})).length <= 5);
  }
});

test("room rental follows Kirayə, including legacy standalone links and clearing the last rental selection", () => {
  const room = { ...control("adx_topic"), visibleWhen: { key: "a69", value: "3724", preserveOrphan: true } };
  assert(!fieldIsVisible(room, {}));
  assert(fieldIsVisible(room, { adx_topic: ["rooms"] }));
  assert(!fieldIsVisible(room, { a69: ["3722"] }));
  assert(fieldIsVisible(room, { a69: ["3724", "3722"] }));
  const [cleared] = pruneDependentFilters([room], { adx_topic: ["rooms"] }, {}, "a69");
  assert.deepEqual(cleared, {});
  assert(!fieldIsVisible(room, cleared));
});

test("all transport scopes place a valid range key behind year and mileage", () => {
  let ranges = 0;
  for (let id = 56; id <= 64; id++) {
    const fields = getTransportFilterFields(String(id));
    for (const field of fields.filter(field => field.kind === "mileage" || field.kind === "year")) {
      assert(field.range?.integer, String(id));
      ranges++;
    }
  }
  assert(ranges > 6);
});
