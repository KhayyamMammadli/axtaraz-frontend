import assert from "node:assert/strict";
import { test } from "node:test";
import { marketGoods } from "./market-goods";
import { discoveryFields, matchesDiscovery } from "./discovery-filters";
import { parseFilters } from "./filter-url";

test("every goods choice and range survives only in its own category", () => {
  for (const field of marketGoods) {
    const key = (field.measure ? "rdx_" : "adx_") + field.id;
    for (const id of field.categories) {
      const category = String(id);
      const fields = discoveryFields(category);
      assert.equal(fields.filter(f => f.id === field.id || f.label === field.label).length, 1, key);
      for (const option of field.measure ? ["1~30"] : Object.keys(field.choices!)) {
        const filters = parseFilters({ category, [key]: option });
        assert.ok(!matchesDiscovery({ title: "Məlumat yoxdur" }, filters), key + option);
        assert.ok(matchesDiscovery({ title: "" }, parseFilters({ category: "65", [key]: option })));
      }
    }
  }
});

test("a book must match language, binding and length together", () => {
  const filters = parseFilters({ category: "133", adx_book_language: "tr,az", adx_binding: "hard", rdx_page_count: "120~400" });
  assert.ok(matchesDiscovery({ title: "Kitab", description: "Azərbaycanca, sərt cild, 240 səhifə" }, filters));
  assert.ok(matchesDiscovery({ title: "Türkcə, 120 səhifəlik sərt cild" }, filters));
  assert.ok(!matchesDiscovery({ title: "Rusca, sərt cild, 240 səhifə" }, filters));
  assert.ok(!matchesDiscovery({ title: "Türkcə, yumşaq cild, 240 səhifə" }, filters));
  assert.ok(!matchesDiscovery({ title: "Türkcə, sərt cild, 401 səhifə" }, filters));
});

test("units and explicit attributes prevent matches on model numbers", () => {
  const bike = parseFilters({ category: "130", rdx_wheel_inch: "27~28", adx_bike_brake: "hydraulic" });
  assert.ok(matchesDiscovery({ title: "27,5 düym, hidravlik disk əyləci" }, bike));
  assert.ok(!matchesDiscovery({ title: "Model 27 hidravlik əyləc" }, bike));
  const aquarium = parseFilters({ category: "157", rdx_aquarium_litres: "90~100" });
  assert.ok(matchesDiscovery({ title: "100 litrlik akvarium" }, aquarium));
  assert.ok(!matchesDiscovery({ title: "Akvarium filtri 100 l/saat" }, aquarium));
});

test("local marketplace examples match by dimensions and material, not price or unrelated digits", () => {
  const examples = [
    ["125", { adx_fabric: "wool", adx_rug_dimensions: "large" }, "Yun xalça 200×300 sm", "Yun xalça 100 × 200 sm"],
    ["130", { adx_frame_material: "aluminum", rdx_bike_gears: "1~1" }, "Alüminium rama, sürətlərin sayı: 1", "Alüminium rama, 1 manat"],
    ["155", { adx_pet_vaccine: "yes" }, "Pekines, 7 ay, peyvəndli", "Pekines, peyvəndli deyil"],
    ["138", { adx_child_height: "junior" }, "5-6 yaş, 110–116 sm", "110 manat"],
    ["114", { adx_fabric: "leather" }, "Təbii dəri çanta", "Süni dəri çanta"],
  ] as const;
  for (const [category, params, yes, no] of examples) {
    const filters = parseFilters({ category, ...params });
    assert.ok(matchesDiscovery({ title: yes }, filters), yes);
    assert.ok(!matchesDiscovery({ title: no }, filters), no);
  }
});
