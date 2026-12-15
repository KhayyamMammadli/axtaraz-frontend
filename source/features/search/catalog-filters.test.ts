import assert from "node:assert/strict";
import { test } from "node:test";
import type { ListingFieldOption } from "@/features/listings/edit-api";
import { catalogFilters, catalogMatcher, withoutCatalogFilters } from "./catalog-filters";
import { filtersToQuery, parseFilters, searchParamsRecord } from "./filter-url";
import { getServiceFilterFields, serviceInventory } from "./service-filters";

function field(id: number, type: string, options: ListingFieldOption["options"] = []): ListingFieldOption {
  return { id, type, options, title: String(id), required: false, placeholder: null, min: null, max: null };
}

const furniture = catalogFilters("118", [
  field(106, "select", [
    { index: "3883", value: "Divanlar və kreslolar", disabled: false },
    { index: "33049", value: "Döşəklər", disabled: false },
    { index: "888", value: "Köhnə seçim", disabled: true },
  ]),
  field(9, "checkbox"),
]);

test("form filters work without facets, preserve multi-selection and remain local", () => {
  assert.deepEqual(Object.keys(furniture[0].options), ["3883", "33049"]);
  const filters = parseFilters({ category: "118", aform_106: ["3883", "33049"], aform_9: "1", price_to: "600" });
  const next = filtersToQuery(new URLSearchParams(), filters);
  assert.deepEqual(parseFilters(searchParamsRecord(new URLSearchParams(next))), filters);
  const base = withoutCatalogFilters(filters);
  assert.deepEqual(base.attrs, {});
  assert.equal(base.priceTo, "600");
  const matches = catalogMatcher(filters, furniture);
  assert.ok(matches({ title: "Künc divanı", description: "Çatdırılma və yığılma pulsuz." }));
  assert.ok(matches({ title: "Ortopedik matras", formFieldValues: { 9: 1 } }));
  assert.ok(!matches({ title: "Künc divanı" }));
  assert.ok(!matches({ title: "Künc divanı", description: "Çatdırılma pulsuz deyil." }));
  assert.ok(!matches({ title: "Künc divanı", description: "Çatdırılma var.", formFieldValues: { 9: 0 } }));
  assert.ok(!matches({ title: "Masa", formFieldValues: { 9: 1 } }));
});

test("text and size combine, numeric tokens match exactly and unrelated scopes ignore them", () => {
  const fields = catalogFilters("111", [field(97, "field"), field(65, "field")]);
  const query = { atext_97: "Nike", atext_65: "42" };
  const matches = catalogMatcher(parseFilters({ category: "111", ...query }), fields);
  assert.ok(matches({ title: "NIKE Air Max, 42 ölçü" }));
  assert.ok(!matches({ title: "Nike 420" }));
  assert.ok(!matches({ title: "Nike, 42", formFieldValues: { 65: "41" } }));
  assert.deepEqual(parseFilters({ category: "60", ...query }).attrs, {});
});

test("age is bounded, numeric and limited to its own category", () => {
  const fields = catalogFilters("135", [field(125, "field")]);
  const matches = catalogMatcher(parseFilters({ category: "135", rform_125: "22~38" }), fields);
  assert.ok(matches({ title: "", formFieldValues: { 125: 22 } }));
  assert.ok(!matches({ title: "", formFieldValues: { 125: 39 } }));
  for (const range of ["17~30", "20~81", "50~20", "abc~30"]) {
    assert.deepEqual(parseFilters({ category: "135", rform_125: range }).ranges, {});
  }
  assert.deepEqual(parseFilters({ category: "111", rform_125: "22~38" }).ranges, {});
});

test("lost item attributes combine without inferring a reward from price", () => {
  const filters = parseFilters({ category: "116", alost_kind: "wallet,bag", alost_place: "metro", alost_reward: "offered" });
  const matches = catalogMatcher(filters, catalogFilters("116", []));
  assert.ok(matches({ title: "Pul kisəsi itib", description: "28 May metrosunda. Mükafat veriləcək." }));
  assert.ok(!matches({ title: "Metroda çanta itib", description: "İçində 100 manat var." }));
  assert.ok(!matches({ title: "Parkda çanta itib", description: "Mükafat veriləcək." }));
});

test("nine specialties retain all controls even with no listings", () => {
  const fields = ["98", "99", "100", "101", "103", "104", "105", "108", "110"].flatMap(getServiceFilterFields);
  assert.equal(fields.length, 18);
  assert.equal(fields.flatMap(field => field.choices).length, 64);
  const query = parseFilters({ category: "104", asrv_type: "child", asrv_schedule: "night" });
  const care = serviceInventory(query);
  assert.ok(care.matches({ title: "Gecə dayə xidməti" }));
  assert.ok(!care.matches({ title: "Gündüz dayə xidməti" }));
});
