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

test("delivery filters honour the shipping switch and read previous free delivery labels", () => {
  const free = parseFilters({ category: "65", adx_delivery_fee: "free" });
  for (const value of ["Ödənişsiz", "Pulsuz"]) {
    assert(matchesDiscovery({title: "Telefon", description: "Çatdırılma haqqı: " + value}, free));
  }
  assert(matchesDiscovery({title: "Telefon", formFieldValues: {9: "1",154: "free"}}, free));
  assert(!matchesDiscovery({title: "Pulsuz çatdırılma", formFieldValues: {9: "1",154: "paid"}}, free));
  const query = { category: "65", adx_delivery_method: "regions,pickup", adx_delivery_fee: "paid" };
  const yes = parseFilters({ ...query, ael_delivery: "var" });
  const no = parseFilters({ ...query, ael_delivery: "yoxdur" });
  assert.deepEqual(yes.attrs?.dx_delivery_method, ["regions"]);
  assert.deepEqual(no.attrs?.dx_delivery_method, ["pickup"]);
  assert.equal(no.attrs?.dx_delivery_fee, undefined);
  assert(matchesDiscovery({title: "Telefon", formFieldValues: {9:"0",155:"pickup"}},no));
});
