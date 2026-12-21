import assert from "node:assert/strict";
import { test } from "node:test";
import { getEditableListing } from "@/features/listings/edit-api";
import { matchesDiscovery } from "./discovery-filters";
import { electronicsInventory } from "./electronics-filters";
import { parseFilters } from "./filter-url";
import { selectedTransportFilters, transportMatches } from "./transport-filter-values";

test("editing preserves false and true on form flags but ignores Boolean values on text fields", async t => {
  t.mock.method(globalThis, "fetch", async () => Response.json({
    id: 9, category_id: 65, params: { city_id: 1, title: "Test", fields: [
      { field_id: 8, value: false }, { field_id: 9, value: true },
      { field_id: 144, value: false }, { field_id: 43, value: false }, { field_id: 13, value: "123" },
    ] },
  }));
  assert.deepEqual((await getEditableListing("9", "test"))?.fields, [
    { field_id: 8, value: "0" }, { field_id: 9, value: "1" },
    { field_id: 144, value: "0" }, { field_id: 13, value: "123" },
  ]);
});

test("explicit used and delivery flags take priority over text in both categories", () => {
  const item = { title: "Tam yeni", description: "Çatdırılma yoxdur", formFieldValues: { 8: 0, 9: "1" } };
  assert(electronicsInventory(parseFilters({ category: "65", ael_condition: "islenmis", ael_delivery: "var" }), []).matches(item));
  assert(transportMatches(item, selectedTransportFilters(parseFilters({ category: "56", a8: "0", a9: "1" }))));
  const changed = { ...item, formFieldValues: { 8: "1", 9: 0 } };
  assert(!electronicsInventory(parseFilters({ category: "65", ael_condition: "islenmis", ael_delivery: "var" }), []).matches(changed));
  assert(!transportMatches(changed, selectedTransportFilters(parseFilters({ category: "56", a8: "0", a9: "1" }))));
});

test("SIM format, eSIM and numeric SIM counts are read directly from the form", () => {
  for (const category of ["65", "78"]) {
    const item = { title: "Micro-SIM", formFieldValues: { 44: "Nano-SIM + eSIM" } };
    assert(matchesDiscovery(item, parseFilters({ category, adx_sim_format: "nano", adx_features: "esim" })));
    assert(!matchesDiscovery(item, parseFilters({ category, adx_sim_format: "micro" })));
    const inventory = electronicsInventory({ categoryId: category, attrs: { el_sim: ["2-sim"] } }, []);
    assert(inventory.matches({ title: "", formFieldValues: { 44: 2 } }));
    assert(!inventory.matches({ title: "", formFieldValues: { 44: "1" } }));
  }
});

test("tablet saved paired capacity and mobile support work together", () => {
  const inventory = electronicsInventory({ categoryId: "78", attrs: {
    el_storage: ["128-gb"], el_ram: ["8-gb"], el_connection: ["mobil-sebeke"],
  } }, []);
  const matches = (sim: string, storage: string) => inventory.matches({ title: "Planşet", formFieldValues: { 44: sim, 52: storage } });
  assert(matches("Nano SIM", "8/128 GB"));
  assert(!matches("0", "8/128 GB"));
  assert(!matches("Nano SIM", "8/256 GB"));
});

test("vehicle range filters handle the matching unit only in legacy seller fields", () => {
  const filters = selectedTransportFilters(parseFilters({ category: "57", r16: "1500~1500", r21: "125000~125000", r20: "2020~2020" }));
  assert.equal(filters.length, 3);
  const match = (size: string, mileage: string, year: string) => transportMatches({ title: "Avtomobil", formFieldValues: { 16: size, 21: mileage, 20: year } }, filters);
  assert(match("1,5 litr", "125 000 km", "2020-ci il"));
  assert(match("1500 sm³", "125000", "2020"));
  assert(!match("1,5", "125 000 km", "2020-ci il"));
  assert(!match("1500 sm³", "125000 mil", "2020"));
  assert(!match("1500 sm³", "125000", "2020-2023"));
});
