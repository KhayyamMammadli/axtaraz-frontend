import assert from "node:assert/strict";
import { test } from "node:test";
import { matchesDiscovery } from "./discovery-filters";
import { electronicsInventory } from "./electronics-filters";
import { parseFilters, filtersToQuery, searchParamsRecord } from "./filter-url";
import { marketTech } from "./market-tech";
import { serviceInventory, getServiceFilterFields, serviceChoices, mergeServiceTopics } from "./service-filters";
import { filterRequirement } from "./filter-relevance";
import { recoveryOptions } from "./search-recovery";

test("all market technology choices survive a URL round trip and reject missing data", () => {
  for (const field of marketTech) for (const category of field.categories) {
    const key = "dx_" + field.id;
    if (!field.choices) continue;
    const choices = Object.keys(field.choices);
    const filters = parseFilters({ category: String(category), ["a" + key]: choices.join(",") });
    assert.deepEqual(filters.attrs?.[key], choices, key);
    assert.equal(matchesDiscovery({ title: "Satılır" }, filters), false, key);
    const query = new URLSearchParams(filtersToQuery(new URLSearchParams(), filters));
    assert.deepEqual(parseFilters(searchParamsRecord(query)), filters);
  }
});

test("camera, network and appliance choices are specific to named features", () => {
  const has = (category: string, key: string, value: string, title: string) =>
    matchesDiscovery({ title }, parseFilters({ category, ["adx_" + key]: value }));
  assert(has("75", "lens_mount", "efs", "Canon EF-S obyektivi"));
  assert(!has("75", "lens_mount", "ef", "Canon EF-S obyektivi"));
  assert(!has("75", "memory_card", "sd", "microSD kart"));
  assert(has("73", "wifi_band", "high", "Router 5 GHz"));
  assert(!has("73", "wifi_band", "high", "Router 2.5 GHz"));
  assert(has("66", "bluetooth_version", "5-3", "Bluetooth 5,3"));
  assert(!has("66", "bluetooth_version", "5-3", "Bluetooth 5.3 dəstəyi yoxdur"));
  assert(has("76", "watch_compatibility", "ios", "iPhone ilə uyğun saat"));
  assert(!has("76", "watch_compatibility", "ios", "iPhone ilə uyğun deyil"));
  assert(has("9", "fridge_layout", "side", "Side-by-side soyuducu"));
  assert(has("37", "dishwasher_size", "full", "Tam ölçülü qabyuyan"));
  assert(has("65", "os", "hyper", "Xiaomi HyperOS"));
  assert(!has("65", "os", "hyper", "Xiaomi 14"));
});

test("services distinguish repair, lessons and cleaning without accepting denials", () => {
  const has = (category: string, kind: string, title: string, field = "srv_type") => {
    const filters = parseFilters({ category, ["a" + field]: kind });
    assert.deepEqual(filters.attrs?.[field], [kind]);
    return serviceInventory(filters).matches({ title });
  };
  assert(has("97", "carpet", "Xalçaların yuyulması"));
  assert(!has("97", "carpet", "Xalça yuma xidməti göstərilmir"));
  assert(has("97", "sofa", "Yumşaq mebel və xalça təmizliyi"));
  assert(has("88", "printer", "Printer təmiri", "srv_equipment"));
  assert(has("94", "accounting", "1C dərsləri"));
  assert(has("91", "print", "Vizitka çapı"));
  assert(has("103", "tattoo", "Tatu və pirsinq"));
});

test("F133: cleaning counts and results handle both word orders and explicit refusals", () => {
  const inventory = serviceInventory({ categoryId: "97" });
  for (const [title, expected] of [
    ["Ofis və mənzil təmizliyi", ["home", "office"]],
    ["Mənzillərin və ofislərin təmizlənməsi", ["home", "office"]],
    ["Xalça və divanların yuyulması", ["carpet", "sofa"]],
    ["Təmir sonrası təmizlik", ["post-renovation"]],
    ["Mənzil təmizliyi, xalçalar yuyulmur", ["home"]],
    ["Xalça yuma. Xalça yuma xidməti göstərilmir", []],
  ] as const) {
    const options = inventory.options([{ title }]).srv_type ?? [];
    assert.deepEqual(options.map(row => row.value).sort(), expected, title);
    const query = parseFilters({ category: "97", asrv_type: "carpet,office" });
    assert.equal(serviceInventory(query).matches({ title }), expected.some(v => v === "carpet" || v === "office"));
  }
});

test("legacy phone and computer branches filter explicit specifications", () => {
  for (const category of ["5", "33", "7", "35"]) {
    const filters = parseFilters({ category, ael_ram: "8-gb" });
    assert.deepEqual(filters.attrs?.el_ram, ["8-gb"]);
    assert(electronicsInventory(filters, []).matches({ title: "8 GB RAM" }));
    assert(!electronicsInventory(filters, []).matches({ title: "16 GB RAM" }));
  }
});

test("irrelevant technical choices are dropped when the product kind changes", () => {
  const fridge = parseFilters({ category: "9", adx_appliance_type: "3894", adx_fridge_layout: "side", adx_dishwasher_size: "full" });
  assert.deepEqual(fridge.attrs?.dx_fridge_layout, ["side"]);
  assert.equal(fridge.attrs?.dx_dishwasher_size, undefined);
  const lens = parseFilters({ category: "75", ael_type: "linzalar", adx_memory_card: "sd", adx_lens_mount: "rf" });
  assert.deepEqual(lens.attrs?.dx_lens_mount, ["rf"]);
  assert.equal(lens.attrs?.dx_memory_card, undefined);
  const server = parseFilters({ category: "73", ael_type: "serverler", adx_wifi_band: "high" });
  assert.equal(server.attrs?.dx_wifi_band, undefined);
});

test("listing text distinguishes input devices, printers, mobile numbers and desktop computers", () => {
  const selected = (category: string, query: Record<string, string>, title: string) => {
    const filters = parseFilters({ category, ...query });
    assert(Object.keys(filters.attrs ?? {}).length || Object.keys(filters.ranges ?? {}).length);
    return matchesDiscovery({ title }, filters);
  };
  assert(selected("68", { rdx_mouse_dpi: "10000~14000" }, "Oyun siçanı 400–12000 DPI"));
  assert(!selected("68", { rdx_mouse_dpi: "10000~14000" }, "Skaner 12000 DPI"));
  assert(!selected("68", { adx_keyboard_mechanism: "mechanical" }, "Mexaniki hissiyatlı membran klaviatura"));
  assert(selected("74", { adx_printer_functions: "wireless" }, "Wi-Fi vasitəsilə simsiz çap"));
  assert(selected("77", { adx_desktop_form: "aio" }, "XTech 24 AIO"));
  assert(!selected("71", { adx_number_payment: "credit" }, "Nağd satış. Kredit yoxdur."));
  assert(selected("71", { adx_number_payment: "credit" }, "Nömrə kreditlə satılır"));
});

test("service inventory distinguishes equipment, translation and professional services", () => {
  for (const [category, value, title] of [
    ["90", "sound", "Səs aparaturalarının icarəsi"],
    ["95", "restoration", "Mebelin təmiri və bərpası"],
    ["102", "drone", "Dron çəkilişi"],
    ["106", "family", "Aliment məsələləri"],
    ["107", "simultaneous", "Sinxron və ardıcıl tərcümə"],
    ["107", "consecutive", "Sinxron və ardıcıl tərcümə"],
  ]) {
    const filters = parseFilters({ category, asrv_type: value });
    assert.deepEqual(filters.attrs?.srv_type, [value]);
    assert(serviceInventory(filters).matches({ title }), title);
  }
});

test("a service remains selectable when the current page has no examples", () => {
  const field = getServiceFilterFields("107").find(row => row.id === "srv_type")!;
  const choices = serviceChoices(field, [{ value: "oral", label: "Şifahi", count: 1 }]);
  assert(choices.has("simultaneous"));
  assert(choices.has("consecutive"));
  assert.equal(choices.size, field.choices.length);
  const slot = getServiceFilterFields("104").find(row => row.id === "srv_slot")!;
  assert.equal(serviceChoices(slot).size, 0);
});

test("F106/F107: Digər shortcuts and service links share one field and matching details", () => {
  const legacy = parseFilters({ category: "110", adx_topic: "tailoring", adx_craft: "sewing" });
  const drawer = mergeServiceTopics(legacy);
  assert.deepEqual(legacy.attrs?.dx_topic, ["tailoring"]);
  assert.deepEqual(drawer.attrs, { srv_type: ["tailoring"], dx_craft: ["sewing"] });
  assert.equal(filterRequirement("110", "adx_craft", ["asrv_type"])?.key, "asrv_type");
  const mixed = new URLSearchParams("category=110&adx_topic=tailoring&asrv_type=tailoring,travel&adx_craft=tent");
  const parsed = parseFilters(searchParamsRecord(mixed));
  assert.deepEqual(parsed.attrs, { srv_type: ["tailoring", "travel"] });
  assert.deepEqual(recoveryOptions(mixed), [{ label: "Xidmətin növü", query: "category=110" }]);
  assert(serviceInventory(parsed).matches({ title: "Turizm xidmətləri" }));
  assert(serviceInventory(parsed).matches({ title: "Dərzi xidməti" }));
  const equipment = parseFilters({ category: "85", adx_topic: "industrial", asrv_type: "4041" });
  assert.deepEqual(equipment.attrs, { dx_topic: ["industrial"], srv_type: ["4041"] });
});

test("F133: a saved service filter can still match its exact field when the form is unavailable", () => {
  for (const [category, field, value] of [["93", 91, "40747"], ["96", 92, "42339"]] as const) {
    const filters = parseFilters({ category, asrv_type: value });
    const listing = { title: "Xidmət", formFieldValues: { [field]: value } };
    const inventory = serviceInventory(filters);
    assert(inventory.matches(listing));
    assert(!inventory.matches({ ...listing, formFieldValues: { [field]: "1" } }));
    assert(!inventory.matches({ ...listing, formFieldValues: { [field + 1]: value } }));
    const option = inventory.options([listing]).srv_type?.[0];
    assert.equal(option?.count, 1);
    assert.equal(option?.label, "Əvvəlki seçim");
    const disabled = serviceInventory(filters, [{
      id: field, type: "select", title: "Xidmətin növü", required: true,
      placeholder: null, min: null, max: null,
      options: [{ index: value, value: "Köhnə seçim", disabled: true }],
    }]);
    assert(!disabled.matches(listing));
  }
});
