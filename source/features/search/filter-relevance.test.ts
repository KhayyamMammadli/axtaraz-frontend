import assert from "node:assert/strict";
import { test } from "node:test";
import type { SearchFilters } from "./api";
import { catalogMatcher } from "./catalog-filters";
import { getLocalSamples } from "./local-samples";
import { discoveryFields, matchesDiscovery } from "./discovery-filters";
import { clearIrrelevantFilters, filterRequirement } from "./filter-relevance";
import { parseFilters } from "./filter-url";

test("phone ports and display options stay device-specific through URL parsing", () => {
  const phone = parseFilters({
    category: "65", adx_connector: "usb-c,usb-a,hdmi,micro,lightning,dp,jack",
    adx_definition: "fhd,8k,uhd", adx_display_panel: "mini,amoled",
  });
  assert.deepEqual(phone.attrs, {
    dx_connector: ["usb-c", "micro", "lightning", "jack"],
    dx_definition: ["fhd"], dx_display_panel: ["amoled"],
  });
  assert(matchesDiscovery({ title: "Telefon, Micro-USB • AMOLED Full HD" }, phone));
  assert(!matchesDiscovery({ title: "Telefon, HDMI • AMOLED Full HD" }, phone));
  assert.deepEqual(parseFilters({ category: "69", adx_connector: "dp,hdmi" }).attrs?.dx_connector, ["dp", "hdmi"]);
  assert.equal(discoveryFields("73").some(field => field.id === "definition"), false);
});

test("appliance controls adapt to indexed and form-backed types and combine compatible choices", () => {
  assert.equal(filterRequirement("117", "adx_cooling", ["a105"])?.key, "a105");
  assert.equal(filterRequirement("117", "adx_cooling", ["aform_105"])?.key, "aform_105");
  assert.equal(filterRequirement("9", "adx_cooling", ["adx_appliance_type"])?.key, "adx_appliance_type");
  assert.equal(filterRequirement("117", "adx_cooling", []), undefined);
  for (const parent of ["form_105", "105"]) {
    const filters: SearchFilters = {
      categoryId: "117",
      attrs: { [parent]: ["3894", "3889"], dx_appliance_features: ["inverter", "drying", "lidar"], dx_cooling: ["no-frost"] },
      ranges: { dx_btu: { min: "7000" }, dx_laundry: { min: "7" }, dx_capacity: { max: "350" } },
    };
    clearIrrelevantFilters(filters);
    assert.deepEqual(filters.attrs?.dx_appliance_features, ["inverter", "drying"]);
    assert.deepEqual(filters.ranges, { dx_laundry: { min: "7" }, dx_capacity: { max: "350" } });
    filters.attrs![parent] = ["3889"];
    clearIrrelevantFilters(filters);
    assert.equal(filters.attrs?.dx_cooling, undefined);
    assert.deepEqual(filters.ranges, { dx_laundry: { min: "7" } });
  }
});

test("old household categories can narrow results by type and real measurements", () => {
  for (const category of ["9", "37"]) {
    const filter = parseFilters({ category, adx_appliance_type: "3889", rdx_laundry: "7~8", rdx_spin: "1200~" });
    assert(matchesDiscovery({ title: "Paltaryuyan 8 kq, 1200 rpm" }, filter));
    assert(!matchesDiscovery({ title: "Paltarqurudan 8 kq, 1200 rpm" }, filter));
    assert(!matchesDiscovery({ title: "Paltaryuyan 5 kq, 1200 rpm" }, filter));
  }
});

test("removes hidden options and ranges across electronics, services, hygiene and parts", () => {
  const cases = [
    ["2", "dx_topic", "phone-parts", "dx_phone_accessory", "case"],
    ["56", "dx_topic", "parts", "dx_engine_part", "turbo"],
    ["66", "45", "3957", "dx_headphone_style", "inear"],
    ["67", "el_type", "prosessorlar-cpu", "dx_drive_type", "ssd"],
    ["70", "el_type", "komputer-oyunlari", "dx_optical_drive", "disc"],
    ["74", "61", "3979", "dx_paper", "a4"],
    ["75", "el_type", "linzalar", "dx_sensor_format", "full"],
    ["78", "el_type", "elektron-kitablar", "el_ram", "8-gb"],
    ["85", "dx_topic", "food-machines", "dx_equipment_detail", "cnc"],
    ["110", "dx_topic", "tailoring", "dx_craft", "tent"],
    ["147", "form_132", "41466", "dx_hygiene_features", "folding"],
  ];
  for (const [categoryId, key, parent, field, value] of cases) {
    const filters: SearchFilters = { categoryId, attrs: { [key]: [parent], [field]: [value] } };
    clearIrrelevantFilters(filters);
    assert.deepEqual(filters.attrs, { [key]: [parent] }, field);
  }
  const audio: SearchFilters = { categoryId: "66", audioType: "headphones", ranges: { dx_audio_power: { min: "25" } } };
  clearIrrelevantFilters(audio);
  assert.deepEqual(audio.ranges, {});
});

test("URL parsing clears incompatible local fields but preserves direct catalogue shortcuts", () => {
  assert.deepEqual(parseFilters({
    category: "117", aform_105: "3894", adx_appliance_features: "inverter,lidar", rdx_laundry: "5~", adx_cooling: "no-frost",
  }).attrs, { form_105: ["3894"], dx_appliance_features: ["inverter"], dx_cooling: ["no-frost"] });
  assert.deepEqual(parseFilters({ category: "117", a105: "3894", rdx_laundry: "5~" }).ranges, {});
  const magazine = parseFilters({ category: "133", aform_121: "4019", adx_topic: "literature", adx_literature: "fiction" });
  assert.deepEqual(magazine.attrs, { form_121: ["4019"] });
  const books = parseFilters({ category: "133", adx_topic: "literature", adx_literature: "fiction" });
  assert.deepEqual(books.attrs, { dx_topic: ["literature"], dx_literature: ["fiction"] });
  const jobs = parseFilters({ category: "165", adx_topic: "couriers", adx_role: "barista,driver" });
  assert.deepEqual(jobs.attrs?.dx_role, ["driver"]);
});

test("development appliance searches combine category, product, technical values and ranges", {
  skip: process.env.NODE_ENV !== "development" || process.env.AXTAR_LOCAL_SAMPLES === "0",
}, () => {
  const options = { 3894: "Soyuducular", 3889: "Paltaryuyanlar", 3893: "Qabyuyanlar", 3895: "Kondisionerlər", 3888: "Tozsoranlar" };
  function find(term: string, params: Record<string, string>) {
    const filters = parseFilters({ category: "117", ...params });
    const match = catalogMatcher(filters, [{ id: "form_105", native: 105, label: "Texnika növü", kind: "choice", options }]);
    return getLocalSamples("117", term).filter(item => match(item) && matchesDiscovery(item, filters)).map(item => item.id);
  }
  assert.deepEqual(find("soyuducu", { aform_105: "3894", adx_cooling: "no-frost", rdx_capacity: "330~360" }), ["sample-117-1"]);
  assert.deepEqual(find("paltaryuyan", { aform_105: "3889", adx_loading: "front", rdx_laundry: "7~8", rdx_spin: "1200~" }), ["sample-117-2"]);
  assert.deepEqual(find("paltaryuyan", { aform_105: "3889", adx_loading: "top", rdx_spin: "~1000" }), ["sample-117-3"]);
  assert.deepEqual(find("paltaryuyan", { aform_105: "3889", adx_loading: "top", rdx_laundry: "8~" }), []);
  assert.deepEqual(find("qabyuyan", { aform_105: "3893", rdx_place_settings: "14~14", adx_appliance_features: "drying" }), ["sample-117-4"]);
  assert.deepEqual(find("kondisioner", { aform_105: "3895", rdx_btu: "11000~", rdx_room_size: "30~40" }), ["sample-117-5"]);
  assert.deepEqual(find("tozsoran", { aform_105: "3888", adx_appliance_features: "lidar", rdx_suction: "4500~" }), ["sample-117-6"]);
});
