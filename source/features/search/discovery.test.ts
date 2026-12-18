import assert from "node:assert/strict";
import { test } from "node:test";
import { discoveryFields, matchesDiscovery, withoutDiscoveryFilters } from "./discovery-filters";
import { matchingTopics, topicHref, topics } from "./discovery-topics";
import { filtersToQuery, parseFilters, searchParamsRecord } from "./filter-url";
import { searchScore } from "./search-relevance";

test("current listings match title and description, never stale highlights", () => {
  const tractor = { title: "MTZ-82 traktor", description: "Dişli və qoşqu komplekt." };
  for (const term of ["traktor", "ТРАКТОР", "tractor", "traxtor", "trakotr", "MTZ82", "disli", "mtz 82", "traktor qoşqu"]) {
    assert(searchScore(tractor, term) > 0, term);
  }
  assert(searchScore({ title: "Traktor" }, "traktor") > searchScore(tractor, "traktor"));
  assert.equal(searchScore(tractor, "MTZ 8"), 0);
  assert.equal(searchScore(tractor, "traktor 83"), 0);
  assert.equal(searchScore({ title: "dfgfdg", description: "fds" }, "traktor"), 0);
  assert(searchScore({ title: "iPhone 15" }, "айфон 15") > 0);
});

test("catalog shortcuts resolve to scoped filters and never use virtual IDs in queries", () => {
  assert.equal(new Set(topics.map(topic => topic[2])).size, topics.length);
  for (const topic of topics) {
    const params = new URL(topicHref(topic), "https://example.org").searchParams;
    const filters = parseFilters(searchParamsRecord(params));
    assert.equal(filters.categoryId, topic[1] ? String(topic[1]) : undefined);
    if (topic[2] === "wheels") assert.deepEqual(filters.attrs?.["10"], ["4050"]);
    else assert.deepEqual(filters.attrs?.dx_topic, [topic[2]]);
  }
  assert(!matchingTopics("traktor").some(t => t[2] === "toy-transport"));
  assert(matchingTopics("oyuncaq traktor").some(t => t[2] === "toy-transport"));
  assert(!matchingTopics("Toyota Prius əyləc diski").some(t => t[2] === "wheels"));
  assert(!matchingTopics("Ütüləmə lövhəsi").some(t => t[2] === "stationery"));
  assert(matchingTopics("Sürətlər qutusu", "56").some(t => t[2] === "parts"));
});

test("each discovery control round-trips and is removed before the backend request", () => {
  for (let id = 0; id <= 166; id++) {
    const fields = discoveryFields(String(id));
    assert.equal(new Set(fields.map(field => field.id)).size, fields.length, String(id));
    for (const field of fields) {
      const key = (field.measure ? "rdx_" : "adx_") + field.id;
      const selection = field.measure ? "1~4" : Object.keys(field.choices ?? {}).join(",");
      const category = id ? String(id) : undefined;
      const filters = parseFilters({ category, [key]: selection });
      const params = new URLSearchParams(filtersToQuery(new URLSearchParams(), filters));
      assert.equal(params.get(key), selection, key);
      const remote = withoutDiscoveryFilters(filters);
      assert.deepEqual(remote.attrs, {});
      assert.deepEqual(remote.ranges, {});
    }
  }
});

test("technical selections combine alternatives, ranges and exclusions", () => {
  const filters = parseFilters({ category: "65", adx_features: "nfc,face", rdx_battery: "3200~3400" });
  assert(matchesDiscovery({ title: "iPhone 15", description: "NFC, 3274 mAh" }, filters));
  assert(matchesDiscovery({ title: "Face ID, 3400 mAh" }, filters));
  for (const title of ["NFC yoxdur, 3274 mAh", "NFC, 3500 mAh", "iPhone 15", "3274 mAh"]) {
    assert(!matchesDiscovery({ title }, filters), title);
  }
  const invalid = parseFilters({ category: "56", adx_features: "nfc", rdx_battery: "1000~5000", adx_system: "__proto__" });
  assert.deepEqual(invalid.attrs, {});
  assert.deepEqual(invalid.ranges, {});
  const free = parseFilters({ adx_topic: "free" });
  assert(!matchesDiscovery({ title: "Pulsuz çatdırılma", priceAmount: 5, adType: "offer" }, free));
  assert(matchesDiscovery({ title: "Pulsuz verirəm", priceAmount: 0, adType: "offer" }, free));
});

test("a consecutive model name outranks loose words and ignores unrelated numbers", () => {
  const speaker = { title: "JBL Flip 6 portativ dinamik" };
  for (const term of ["JBL Flip 6", "jbl flip6", "JBL FLIP-6"]) {
    assert(searchScore(speaker, term) > searchScore({ title: "JBL dinamik, 6-cı nəsil Flip" }, term));
    assert.equal(searchScore({ title: "JBL Flip 5", description: "6 saat batareya" }, term), 0);
    assert.equal(searchScore({ title: "JBL Flip 60" }, term), 0);
    assert(searchScore({ title: "Dinamik", description: "JBL Flip 6" }, term) > 0);
  }
  assert(searchScore({ title: "JBL Flip 6" }, "JBL Flip 6") > searchScore(speaker, "JBL Flip 6"));
});
