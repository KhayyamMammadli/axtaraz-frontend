import assert from "node:assert/strict";
import { test } from "node:test";
import { APARTMENTS_CATEGORY, FOREIGN_PROPERTY_CATEGORY } from "@/features/search/property-filter-fields";
import { OTHER_SERVICES_CATEGORY, mergeServiceTopics } from "@/features/search/service-filters";
import { listingFilterQuery, listingFilterSelection } from "./listing-filter-url";
import { listingFilterConfig } from "./listing-filter-config";

test("a legacy apartment metro implies Bakı and moving to another city removes the metro", () => {
  const filters = { categoryId: APARTMENTS_CATEGORY };
  const params = new URLSearchParams("title=ev&page=2&metro=Nizami&photo=token");
  const { initialValues } = listingFilterSelection(filters, params);
  assert.deepEqual(initialValues.location, ["Bakı"]);
  assert.deepEqual(initialValues.metro, ["Nizami"]);
  const query = new URLSearchParams(listingFilterQuery(filters, params.toString(), "Bakı",
    { ...initialValues, location: ["Gəncə"] }, { rfloor: { min: " 2 ", max: "" } }));
  assert.equal(query.get("location"), "Gəncə");
  assert.equal(query.get("rfloor"), "2~");
  assert.equal(query.get("title"), "ev");
  assert.equal(query.get("photo"), "token");
  assert.equal(query.has("page") || query.has("metro"), false);
});

test("switching to foreign property clears domestic locations and previous category attributes", () => {
  const params = new URLSearchParams("location=Bakı&metro=Nizami&rfloor=2~&adeed=yes");
  const query = new URLSearchParams(listingFilterQuery({ categoryId: APARTMENTS_CATEGORY }, params.toString(), "Bakı",
    { category: [FOREIGN_PROPERTY_CATEGORY], location: ["Bakı"], metro: ["Nizami"], adeed: ["yes"] },
    { rfloor: { min: "2", max: "" }, price: { min: "105", max: "" } }));
  assert.deepEqual([...query.keys()], ["category", "price_from"]);
  assert.equal(query.get("category"), FOREIGN_PROPERTY_CATEGORY);
});

test("changing price preserves a service shortcut until its type changes", () => {
  const applied = { categoryId: OTHER_SERVICES_CATEGORY, attrs: { dx_topic: ["tailoring"] } };
  const { initialValues } = listingFilterSelection(mergeServiceTopics(applied), new URLSearchParams());
  assert.deepEqual(initialValues.asrv_type, ["tailoring"]);
  const query = new URLSearchParams(listingFilterQuery(applied, "", "Bakı", initialValues, { price: { min: "20", max: "" } }));
  assert.equal(query.get("adx_topic"), "tailoring");
  assert.equal(query.has("asrv_type"), false);
  const changed = new URLSearchParams(listingFilterQuery(applied, "", "Bakı", { ...initialValues, asrv_type: ["travel"] }, {}));
  assert.equal(changed.get("asrv_type"), "travel");
  assert.equal(changed.has("adx_topic"), false);
});

test("unloaded categories and missing facets retain removable controls in the listing configuration", () => {
  const filters = { categoryId: APARTMENTS_CATEGORY, attrs: { 999: ["red"] } };
  const options = { loading: false, error: "", retry() {}, data: [], options: [] };
  const config = listingFilterConfig({
    filters, facets: [], sources: {}, leafCategories: options, topCategories: options,
    places: options, stations: options, selection: listingFilterSelection(filters, new URLSearchParams()),
    bakuTitle: "Bakı", categoryTitle: "Mənzillər",
  });
  assert.equal(config.fields.find(field => field.key === "category")?.valueLabels?.[APARTMENTS_CATEGORY], "Mənzillər");
  assert.deepEqual(config.fields.find(field => field.key === "a999")?.options, ["Hamısı", "red"]);
  assert.equal(config.mobileListings?.scopeKey, "category");
  assert.ok(config.drawerFields?.some(field => field.key === "price"));
});
