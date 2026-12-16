import assert from "node:assert/strict";
import { test } from "node:test";
import { getLocalSamples } from "./local-samples";
import { sampleGroups } from "./local-sample-data";
import { mobileNumberMatches, parseMobileNumber } from "@/features/listings/mobile-numbers";
import { searchScore } from "./search-relevance";
import { matchesDiscovery } from "./discovery-filters";
import { topicHref, topics } from "./discovery-topics";
import { parseFilters } from "./filter-url";
import { serviceInventory } from "./service-filters";

test("sample groups have stable non-overlapping IDs, valid prices and distinct search examples", () => {
  const categories = new Set<number>();
  for (const [id, parent, , rows] of sampleGroups) {
    assert(!categories.has(id));
    categories.add(id);
    assert(parent > 0 && rows.length > 0);
    assert.equal(new Set(rows.map(([title]) => title)).size, rows.length);
    for (const [title, price, description] of rows) {
      assert(title && description);
      assert(Number.isFinite(price) && price >= 0);
      assert.equal(searchScore({ title, description }, "zzqwwf"), 0);
    }
  }
});

test("examples are isolated from production data and have no contact or remote actions", () => {
  const examples = getLocalSamples();
  if (process.env.NODE_ENV !== "development" || process.env.AXTAR_LOCAL_SAMPLES === "0") {
    assert.deepEqual(examples, []);
    return;
  }
  assert.equal(examples.filter(item => !item.program).length, sampleGroups.flatMap(group => group[3]).length);
  assert.equal(new Set(examples.map(item => item.id)).size, examples.length);
  assert.equal(getLocalSamples("2", "iPhone").length, 2);
  assert.equal(getLocalSamples("119", "iPhone").length, 0);
  for (const item of examples) {
    assert.equal(item.href, `/sample-ad/${item.slug}`);
    assert.match(item.id, /^sample-\d+-\d+$/);
    assert(!item.seller && !item.phone && !item.offers);
    if (item.program) assert.equal(item.business?.href, "/ownerships/aveo-academy");
    else assert(!item.business);
  }
});

test("sample number masks and service choices narrow real card data", () => {
  const numbers = sampleGroups.find(([id]) => id === 71)![3];
  const matching = numbers.filter(([, , , fields]) =>
    mobileNumberMatches(parseMobileNumber(String(fields?.[54]))!, { prefix: "50", digits: "7?7????" }));
  assert.deepEqual(matching.map(([, , , fields]) => fields?.[54]), ["0507070101", "0507170202", "0507270303"]);
  const services = sampleGroups.find(([id]) => id === 98)![3];
  const climate = serviceInventory({ categoryId: "98", attrs: { srv_type: ["climate"], srv_warranty: ["yes"] } });
  assert.equal(services.filter(([title, , description]) => climate.matches({ title, description })).length, 1);
});


test("each catalog shortcut can find a local example in its own scope", () => {
  if (process.env.NODE_ENV !== "development" || process.env.AXTAR_LOCAL_SAMPLES === "0") return;
  for (const topic of topics) {
    const params = new URL(topicHref(topic), "http://localhost").searchParams;
    const filters = parseFilters(Object.fromEntries(params));
    const examples = getLocalSamples(filters.categoryId).filter(item => matchesDiscovery(item, filters)
      && (topic[2] !== "wheels" || item.formFieldValues?.[10] === "4050"));
    assert.ok(examples.length, topic[3]);
    if (topic[2] === "free") {
      assert.ok(examples.every(item => item.priceAmount === 0 && item.adType === "offer"));
      assert.ok(examples.some(item => item.title.includes("pulsuz verirəm")));
    }
  }
  assert.deepEqual(getLocalSamples(undefined, "traktor"), []);
});
