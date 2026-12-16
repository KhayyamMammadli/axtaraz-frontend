import assert from "node:assert/strict";
import { test } from "node:test";
import type { Listing } from "@/features/listings/data";
import { discoveryFields, matchesDiscovery } from "./discovery-filters";
import { parseFilters } from "./filter-url";
import { propertyMatches, selectedPropertyFilters } from "./property-filter-values";
import { selectedTransportFilters, transportMatches } from "./transport-filter-values";

test("financing needs affirmative terms and separates internal credit from ordinary credit", () => {
  const query = (value: string) => parseFilters({ category: "79", adx_property_financing: value });
  assert.deepEqual(query("mortgage").attrs?.dx_property_financing, ["mortgage"]);
  assert(matchesDiscovery({ title: "İpotekaya yararlıdır" }, query("mortgage")));
  assert(!matchesDiscovery({ title: "İpotekaya yararlı deyil" }, query("mortgage")));
  assert(matchesDiscovery({ title: "Daxili kreditlə satılır" }, query("internal")));
  assert(!matchesDiscovery({ title: "Daxili kreditlə satılır" }, query("credit")));
});

test("5+ includes homes above the exact room options", () => {
  const selected = selectedPropertyFilters(parseFilters({ category: "79", a73: "5plus" }));
  assert.equal(selected.length, 1);
  for (const count of [4, 5, 21]) {
    assert.equal(propertyMatches({ title: count + " otaqlı mənzil" } as Listing, selected), count >= 5);
  }
});

test("factory market requires explicit market language and combines with power", () => {
  const query = parseFilters({ category: "57", adx_factory_market: "eu" });
  assert.deepEqual(query.attrs?.dx_factory_market, ["eu"]);
  query.ranges = { dx_engine_hp: { min: "120" } };
  assert(matchesDiscovery({ title: "Avropa bazarı üçün, 180 a.g." }, query));
  for (const title of ["Avropa istehsalı 180 a.g.", "Avropa bazarı üçün deyil, 180 a.g.", "Avropa bazarı, 110 a.g."]) {
    assert(!matchesDiscovery({ title }, query), title);
  }
});

test("new engine, gearbox and equipment choices work together", () => {
  const selected = selectedTransportFilters(parseFilters({ category: "57", a15: "diesel_hybrid", a17: "dht", avehicle_equipment: "rear_camera" }));
  assert.equal(selected.length, 3);
  const title = "Dizel-hibrid DHT";
  assert(transportMatches({ title, description: "Arxa görüntü kamerası." }, selected));
  assert(!transportMatches({ title, description: "Arxa görüntü kamerası yoxdur." }, selected));
});

test("brake discs and non-original parts do not get classified as wheels and original parts", () => {
  for (const category of ["14", "42"]) {
    const title = "Qeyri-orijinal əyləc diski";
    assert(matchesDiscovery({ title }, parseFilters({ category, adx_spares_kind: "braking", adx_part_source: "replacement" })));
    assert(!matchesDiscovery({ title }, parseFilters({ category, adx_spares_kind: "tyres" })));
    assert(!matchesDiscovery({ title }, parseFilters({ category, adx_part_source: "original" })));
  }
});

test("market filters are unique within every assigned category", () => {
  for (const id of [1, 3, 14, 29, 31, 42, 56, 57, 58, 59, 60, 61, 62, 63, 64, 79, 80, 81, 82, 83, 84]) {
    const fields = discoveryFields(String(id));
    for (const key of ["id", "label"] as const) {
      assert.equal(new Set(fields.map(field => field[key])).size, fields.length, String(id) + key);
    }
  }
});

test("wheel subtypes are scoped to 4050 and distinguish wheel covers from rims", () => {
  const selected = (option: string, parent = "4050") =>
    selectedTransportFilters(parseFilters({ category: "56", a10: parent, awheel_kind: option }));
  assert.equal(selected("cover", "4047").length, 1);
  for (const [value, title] of Object.entries({
    tyre: "Yay şinləri 205/55 R16", wheel: "Təkərlər", rim: "Disklər R17", cover: "Disk qapaqları", accessory: "Təkər boltu",
  })) {
    const filters = selected(value);
    assert.equal(filters.length, 2);
    assert(transportMatches({ title }, filters), value);
    assert(!transportMatches({ title: "Əyləc diski" }, filters));
  }
  assert(!transportMatches({ title: "Disk qapaqları" }, selected("rim")));
});

test("tractor-hour ranges read grouped thousands as one number", () => {
  const hours = (range: string) => parseFilters({ category: "62", adx_machine_drive: "wheels", rdx_tractor_hours: range });
  for (const reading of ["1200", "1 200", "1.200", "1 200"]) {
    const item = { title: `Təkərli traktor ${reading} motosaat` };
    assert(matchesDiscovery(item, hours("1200~1200")), reading);
    assert(!matchesDiscovery(item, hours("100~300")), reading);
  }
});
