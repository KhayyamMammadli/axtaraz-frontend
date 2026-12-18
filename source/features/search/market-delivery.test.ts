import assert from "node:assert/strict";
import { test } from "node:test";
import { matchesDiscovery } from "./discovery-filters";
import { parseFilters } from "./filter-url";

test("shipping costs combine with fulfilment without assuming that delivery is free", () => {
  const query = parseFilters({ category: "65", adx_delivery_fee: "free", adx_delivery_method: "regions" });
  const item = { title: "Telefon", description: "Bölgələrə çatdırılma var. Çatdırılma pulsuzdur." };
  assert(matchesDiscovery(item, query));
  assert(!matchesDiscovery({ ...item, formFieldValues: { 9: "0" } }, query));
  assert(!matchesDiscovery({ title: "Pulsuz çatdırılma" }, query));
  for (const description of ["Çatdırılma var", "Çatdırılma pulsuz deyil", "Pulsuz çatdırılma yoxdur"]) {
    assert(!matchesDiscovery({ title: "Telefon", description }, parseFilters({ category: "65", adx_delivery_fee: "free" })));
  }
  const pickup = parseFilters({ category: "118", adx_delivery_method: "pickup" });
  assert(matchesDiscovery({ title: "Ünvandan götürmə", formFieldValues: { 9: "0" } }, pickup));
  assert(!matchesDiscovery({ title: "Ünvandan götürmə", adType: "wanted" }, pickup));
  for (const category of ["79", "165", "71"]) assert(!parseFilters({ category, adx_delivery_fee: "free" }).attrs?.dx_delivery_fee);
});
