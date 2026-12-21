import assert from "node:assert/strict";
import { test } from "node:test";
import { selectedTransportFilters, transportMatches } from "@/features/search/transport-filter-values";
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
