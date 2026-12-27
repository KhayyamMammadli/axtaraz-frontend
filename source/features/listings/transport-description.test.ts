import assert from "node:assert/strict";
import { test } from "node:test";
import { selectedTransportFilters, transportFilterOptions, transportMatches } from "@/features/search/transport-filter-values";
import { descriptionAttributes } from "./description-attributes";
import { appendAttribute } from "./description-attributes.fixture";
import { transportDescriptionFields } from "./transport-description";

test("tyre and drive controls require their matching parent option", () => {
  assert.equal(transportDescriptionFields("56", { 10: "4047" }).length, 0);
  assert(!transportDescriptionFields("57", { 19: "54986" }).some(item => item.id === "vehicle_drive_system"));
  assert.equal(transportDescriptionFields("65", {}).length, 0);
});

for (const [categoryId, formFieldValues] of Object.entries<Record<number, string>>({
  "56": { 10: "4050" }, "57": { 19: "54987" }, "58": {}, "63": {}, "64": {},
})) {
  test("transport description fields match their own filters in " + categoryId, () => {
    const fields = transportDescriptionFields(categoryId, formFieldValues);
    assert.ok(fields.length);
    for (const field of fields) {
      if (field.input) continue; // Custom wheel inputs are exercised with their search keys below.
      const samples = field.choices ? Object.keys(field.choices) : [field.id === "vessel_length" ? "7.5" : "34"];
      for (const value of samples) {
        const description = field.format(value);
        assert(description.startsWith(field.label + ": "));
        const attrs: Record<string, string[]> = categoryId === "56" ? { 10: ["4050"] } : {};
        if (field.choices) attrs[field.id] = [value];
        const ranges = field.choices ? {} : { [field.id]: { min: value, max: value } };
        const filters = selectedTransportFilters({ categoryId, attrs, ranges });
        assert(filters.some(item => item.field.id === field.id));
        const item = { title: "Satılır", adType: "offer" as const, formFieldValues };
        assert(!transportMatches(item, filters));
        assert(transportMatches({ ...item, description }, filters), description);
      }
    }
  });
}

const wheelValues = { 10: "4050" };
const wheelFields = descriptionAttributes("56", wheelValues, "offer", [10, 11, 8, 9]);

function wheelDescription(inputs: Record<string, string>) {
  let description = "";
  for (const [id, raw] of Object.entries(inputs)) {
    const field = wheelFields.find(field => field.id === id);
    assert(field, id);
    const result = appendAttribute(description, field, raw);
    assert(result.next, result.error);
    description = result.next;
  }
  return description;
}

function wheelFilters(values: Record<string, string>) {
  const attrs = Object.fromEntries(Object.entries({ ...wheelValues, ...values }).map(([key, value]) => [key, [value]]));
  const selection = selectedTransportFilters({ categoryId: "56", attrs });
  assert.equal(selection.length, Object.keys(attrs).length);
  return selection;
}

for (const [inputs, expected] of [
  [{ tire_width: "205" }, { tire_width: "205" }],
  [{ tire_profile: "55" }, { tire_profile: "55" }],
  [{ tire_width: "205", tire_profile: "55" }, { tire_width: "205", tire_profile: "55" }],
  [{ tire_width: "205", tire_profile: "55", rim_diameter: "16" }, { tire_size: "205-55-r16", tire_width: "205", tire_profile: "55", rim_diameter: "16" }],
  [{ tire_size: "205/55R16", wheel_kind: "tyre", tire_season: "summer" }, { tire_size: "205-55-r16", tire_width: "205", tire_profile: "55", rim_diameter: "16", wheel_kind: "tyre", tire_season: "summer" }],
  [{ tire_size: "17x7,5J", rim_bolt_pattern: "5x114,3", wheel_kind: "rim" }, { tire_size: "rim-7.5-17", rim_diameter: "17", rim_bolt_pattern: "5x114.3", wheel_kind: "rim" }],
] as [Record<string, string>, Record<string, string>][]) {
  test("wheel description matches search and inventory for " + JSON.stringify(inputs), () => {
    const description = wheelDescription(inputs);
    const item = { title: "Satılır", description, formFieldValues: wheelValues };
    const filters = wheelFilters(expected);
    assert(transportMatches(item, filters), description);
    assert(!transportMatches({ ...item, formFieldValues: { 10: "4047" } }, filters));
    const options = transportFilterOptions("56", [item]);
    for (const [key, value] of Object.entries(expected)) {
      assert.deepEqual(options[key as keyof typeof options]?.filter(entry => entry.count).map(entry => entry.value), [value]);
    }
  });
}

test("separate dimensions do not borrow other dimensions from a different tyre", () => {
  const description = wheelDescription({ tire_width: "215", tire_profile: "45" });
  const item = { title: "205/55 R16", description, formFieldValues: wheelValues };
  assert(!transportMatches(item, wheelFilters({ tire_width: "215", tire_profile: "55" })));
  assert(!transportMatches(item, wheelFilters({ tire_width: "215", rim_diameter: "16" })));
  assert(!transportMatches(item, wheelFilters({ tire_size: "215-45-r16" })));
});

test("wheel inputs reject incomplete, out-of-range and ambiguous details", () => {
  for (const [id, invalid] of Object.entries({
    tire_width: ["104", "406", "195.5"], tire_profile: ["19", "96", "-35"],
    tire_size: ["205/55", "7J × 31", "205/55 R16 extra", "205/55 R16 215/55 R16"],
    rim_bolt_pattern: ["5x", "2x100", "5×251", "PCD 5×114.3"],
  })) {
    const field = wheelFields.find(field => field.id === id);
    assert(field);
    for (const raw of invalid) assert(appendAttribute("", field, raw).error, raw);
  }
});
