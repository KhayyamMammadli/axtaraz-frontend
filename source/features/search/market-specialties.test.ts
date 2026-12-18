import assert from "node:assert/strict";
import { test } from "node:test";
import { marketSpecialties } from "./market-specialties";
import { discoveryFields, matchesDiscovery } from "./discovery-filters";
import { parseFilters, filtersToQuery, searchParamsRecord } from "./filter-url";

test("all specialty fields are scoped, unique and survive navigation", () => {
  const categories = [...new Set(marketSpecialties.flatMap(field => field.categories))];
  assert.equal(categories.length, 25);
  for (const id of categories) {
    const category = String(id);
    const fields = discoveryFields(category);
    assert.equal(new Set(fields.map(field => field.label)).size, fields.length, category);
    assert.equal(new Set(fields.map(field => field.id)).size, fields.length, category);
    for (const field of fields) {
      const key = (field.measure ? "rdx_" : "adx_") + field.id;
      assert.match(field.id, /^[a-z_]+$/);
      const values = field.measure ? "1~40" : Object.keys(field.choices ?? {}).join(",");
      const filters = parseFilters({ category, [key]: values });
      assert(!matchesDiscovery({ title: "Məlumat yoxdur" }, filters), key);
      const params = new URLSearchParams(filtersToQuery(new URLSearchParams(), filters));
      assert.equal(params.get(key), values, key);
      assert.deepEqual(parseFilters(searchParamsRecord(params)), filters);
    }
  }
});

test("parent and child categories accept related terms together and exclude missing information", () => {
  const cases: Array<[string[], string, Record<string, string>]> = [
    [["10", "38"], "İnşaat üçün kabel", { adx_construction_type: "electrical" }],
    [["11", "39"], "Pişik üçün quru yem", { adx_pet_for: "cat", adx_pet_supplies: "food", adx_feed_form: "dry" }],
    [["12", "40", "27", "55"], "Topdan kənd pendiri və süd", { adx_grocery_type: "dairy", adx_sale_lot: "bulk" }],
    [["13", "41"], "Restoran avadanlığı icarəyə verilir", { adx_equipment_use: "restaurant", adx_equipment_deal: "rent" }],
    [["15", "43"], "Qadın palto, ölçü XL, qara", { adx_apparel_for: "women", adx_apparel_size: "xl", adx_goods_color: "black" }],
    [["16", "44"], "Ətir 30 ml", { adx_beauty_type: "fragrance", rdx_volume_ml: "25~40" }],
    [["19", "47"], "Vitrin nümunəsi, telefon 25% endirim", { adx_outlet_reason: "display", rdx_outlet_discount: "20~30" }],
    [["23", "51"], "Hazır kafe avadanlıqla", { adx_enterprise_type: "dining", adx_enterprise_assets: "equipment" }],
    [["24", "52"], "Ev üçün qamət korrektoru", { adx_medical: "posture", adx_medical_setting: "home" }],
    [["25", "53"], "585 əyar üzük 3,4 qram", { adx_jewel_type: "ring", adx_gold_fineness: "585", rdx_jewel_weight: "3~4" }],
    [["26", "54"], "Restoran 60 nəfərlik, milli mətbəx", { adx_venue_type: "restaurant", adx_cuisine: "local", rdx_venue_capacity: "50~70" }],
    [["28"], "Tennis raketkası", { adx_recreation: "racket" }],
  ];
  for (const [categories, title, params] of cases) for (const category of categories) {
    const filters = parseFilters({ category, ...params });
    assert(matchesDiscovery({ title }, filters), category + " " + title);
    assert(!matchesDiscovery({ title: "Məlumat yoxdur" }, filters));
  }
});

test("prices, arbitrary percentages and negated business assets are not attributes", () => {
  assert(!matchesDiscovery({ title: "Üzük 585 AZN" }, parseFilters({ category: "25", adx_gold_fineness: "585" })));
  assert(!matchesDiscovery({ title: "50% pambıqdır" }, parseFilters({ category: "19", rdx_outlet_discount: "10~80" })));
  assert(!matchesDiscovery({ title: "Obyekt daxil deyil" }, parseFilters({ category: "23", adx_enterprise_assets: "premises" })));
});
