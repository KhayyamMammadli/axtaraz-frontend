import assert from "node:assert/strict";
import { test } from "node:test";
import { availableChoices, fieldIsVisible, pruneDependentFilters, toggleFilterValue } from "@/features/filters/filter-selection";
import type { FilterField } from "@/features/filters/search-filters";
import { matchesAudioType } from "./audio-product-types";
import { electronicsInventory } from "./electronics-filters";
import { filtersToQuery, parseFilters, searchParamsRecord, type UrlParams } from "./filter-url";
import { serviceInventory } from "./service-filters";
import { selectedTransportFilters, transportMatches } from "./transport-filter-values";

function roundTrip(params: UrlParams) {
  const applied = parseFilters(params);
  const query = new URLSearchParams(filtersToQuery(new URLSearchParams(), applied));
  assert.deepEqual(parseFilters(searchParamsRecord(query)), applied);
  return applied;
}

test("multiple brands keep matching models, removing the last brand clears every model", () => {
  const brand: FilterField = { key: "brand", label: "Marka", multiple: true, options: ["apple", "samsung"] };
  const model: FilterField = {
    key: "model", label: "Model", multiple: true, options: ["iphone", "galaxy"],
    visibleWhen: { key: "brand" },
    dependencies: [{ key: "brand", matchRequired: true, choices: { iphone: ["apple"], galaxy: ["samsung"] } }],
  };
  const apple = { brand: ["apple"] };
  assert.deepEqual(availableChoices(model, apple), ["iphone"]);
  const both = toggleFilterValue(apple, brand, "samsung");
  assert.deepEqual(availableChoices(model, both), model.options);
  const selected = { ...both, model: model.options };
  const [remaining] = pruneDependentFilters([brand, model], toggleFilterValue(selected, brand, "apple"), {}, "brand");
  assert.deepEqual(remaining, { brand: ["samsung"], model: ["galaxy"] });
  const [empty] = pruneDependentFilters([brand, model], toggleFilterValue(remaining, brand, "samsung"), {}, "brand");
  assert.deepEqual(empty, {});
  assert.equal(fieldIsVisible(model, empty), false);
  assert.deepEqual(selected.model, ["iphone", "galaxy"]);
});

test("multi-parent visibility removes hidden ranges and incompatible choices without mutating applied values", () => {
  const screen = { key: "screen", label: "Ekran", options: [], visibleWhen: { key: "type", values: ["tv", "monitor"] } };
  const features = { key: "features", label: "Funksiyalar", options: ["smart", "usb"],
    dependencies: [{ key: "type", choices: { smart: ["tv"] } }] };
  const ranges = { screen: { min: "24", max: "32" }, price: { min: "100", max: "" } };
  assert.equal(fieldIsVisible(screen, { type: ["other", "monitor"] }), true);
  const [next, nextRanges] = pruneDependentFilters([screen, features], { type: ["other"], features: ["usb", "smart"] }, ranges, "type");
  assert.deepEqual(next.features, ["usb"]);
  assert.deepEqual(nextRanges, { price: ranges.price });
  assert.equal(ranges.screen.min, "24");
});

test("vehicle fuel and transmission accept alternatives within each group and intersect across groups", () => {
  const selected = selectedTransportFilters(roundTrip({ category: "57", a15: ["7689", "7692"], a17: "7673,7674" }));
  const matches = (fuel: number, gearbox: number) => transportMatches({ title: "Avtomobil", formFieldValues: { 15: fuel, 17: gearbox } }, selected);
  assert.equal(matches(7689, 7673), true);
  assert.equal(matches(7692, 7674), true);
  assert.equal(matches(7688, 7674), false);
  assert.equal(matches(7692, 7675), false);
});

test("electronics, service and native form options survive navigation with multiple values", () => {
  const phones = roundTrip({ category: "65", ael_brand: ["apple,samsung", "apple"], ael_storage: "128-gb,256-gb" });
  assert.deepEqual(phones.attrs?.el_brand, ["apple", "samsung"]);
  const electronics = electronicsInventory(phones, []);
  assert(electronics.matches({ title: "Apple iPhone 14 128 GB" }));
  assert(electronics.matches({ title: "Samsung Galaxy S23 256 GB" }));
  assert(!electronics.matches({ title: "Samsung Galaxy S23 512 GB" }));
  assert(!electronics.matches({ title: "Xiaomi Redmi Note 11 128 GB" }));
  const care = serviceInventory(roundTrip({ category: "104", asrv_type: ["child", "elderly"], asrv_schedule: "night" }));
  assert(care.matches({ title: "Gecə dayə xidməti" }));
  assert(care.matches({ title: "Gecə yaşlılara qulluq" }));
  assert(!care.matches({ title: "Gündüz dayə xidməti" }));
  assert.deepEqual(roundTrip({ category: "117", a105: ["100", "200"] }).attrs, { 105: ["100", "200"] });
});

test("cross-category form fields, duplicate aliases and unsupported raw facets are discarded", () => {
  const kitchen = roundTrip({ category: "117", aform_105: "3344", a105: "33", aform_137: "112", atext_95: "a", a132: "412", r125: "1~5" });
  assert.deepEqual(kitchen.attrs, { form_105: ["3344"] });
  assert.deepEqual(kitchen.ranges, {});
  assert.deepEqual(roundTrip({ category: "79", a15: "7689", r20: "2020~" }).attrs, {});
  assert.deepEqual(roundTrip({ category: "65", ael_model: "iphone", ael_delivery: "bad" }).attrs, {});
});

test("audio picker matches alternative product types and preserves links with one selected item", () => {
  const audio = roundTrip({ category: "66", audio_type: ["speakers", "headphones"], a45: "3957" });
  assert.deepEqual(audio.audioType, ["speakers", "headphones"]);
  assert.deepEqual(audio.attrs, {});
  assert(matchesAudioType({ title: "JBL Flip 6" }, audio.audioType));
  assert(matchesAudioType({ title: "Qulaqlıq" }, audio.audioType));
  assert(!matchesAudioType({ title: "Mikrofon" }, audio.audioType));
  assert.equal(roundTrip({ category: "66", audio_type: "speakers" }).audioType, "speakers");
});

test("footer type links become visible category picks and clearing strips type from the URL", () => {
  assert.deepEqual(roundTrip({ type: "wanted" }).adTypes, ["wanted"]);
  assert.deepEqual(roundTrip({ type: ["lost,wanted", "wanted"] }).adTypes, ["wanted", "lost"]);
  assert.deepEqual(roundTrip({ category: "79", type: "wanted,offer" }).attrs, { property_intent: ["offer", "wanted"] });
  assert.deepEqual(roundTrip({ type: "offer", category: "79" }).attrs, { property_intent: ["offer"] });
  assert.deepEqual(roundTrip({ type: "lost", category: "57" }).attrs, { transport_intent: ["lost"] });
  assert.equal(roundTrip({ type: "invalid" }).adTypes, undefined);
  assert.equal(filtersToQuery(new URLSearchParams("type=wanted&title=traktor"), {}), "title=traktor");
});
