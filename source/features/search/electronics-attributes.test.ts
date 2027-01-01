import assert from "node:assert/strict";
import { test } from "node:test";
import type { ListingFieldOption } from "@/features/listings/edit-api";
import { listingFilterFields } from "@/features/listings/listing-filter-fields";
import { phoneModels, phoneFilterDefaults } from "@/features/listings/phone-specifications";
import { relevantFields } from "@/features/listings/posting-fields";
import { matchesDiscovery } from "./discovery-filters";
import { electronicsInventory } from "./electronics-filters";
import { parseFilters } from "./filter-url";
import { getListingResults } from "./listing-results";

function field(id: number, title: string, index?: string, value = index): ListingFieldOption {
  return { id, title, required: false, type: index ? "select" : "field", min: null, max: null, placeholder: null,
    options: index && value ? [{ index, value, disabled: false }] : [] };
}

// Posted value and published label must both work, even when the title contains no specifications.
const cases: [string, ListingFieldOption, string, string][] = [
  ["30", field(152, "Telefon aksesuarı", "case", "Telefon qabı"), "adx_phone_accessory", "case"],
  ["65", field(160, "Əməliyyat sistemi", "ios", "iOS"), "adx_os", "ios"],
  ["66", field(275, "Qulaqlıq forması", "inear", "Qulaqdaxili"), "adx_headphone_style", "inear"],
  ["67", field(284, "Ekran növü", "IPS"), "ael_panel", "ips"],
  ["68", field(295, "Siçanın maksimal həssaslığı, DPI"), "rdx_mouse_dpi", "8000~8000"],
  ["69", field(297, "Ekran ölçüsü, düym"), "ael_screen", "15-6"],
  ["70", field(302, "Platforma", "PlayStation 5"), "ael_platform", "playstation-5"],
  ["71", field(308, "Nömrənin ödəniş üsulu", "credit", "Kreditlə"), "adx_number_payment", "credit"],
  ["72", field(290, "Ekran imkanları", "hdr", "HDR"), "adx_display_features", "hdr"],
  ["73", field(312, "Wi-Fi standartı", "Wi-Fi 4"), "ael_wifi", "wi-fi-4"],
  ["74", field(317, "Çap texnologiyası", "Lazer"), "ael_printtype", "lazer"],
  ["75", field(327, "Sensor formatı", "full", "Full Frame"), "adx_sensor_format", "full"],
  ["76", field(333, "Korpus materialı", "steel", "Polad"), "adx_watch_case", "steel"],
  ["77", field(167, "RAM", "16", "16 GB"), "ael_ram", "16-gb"],
  ["78", field(337, "Şəbəkə", "Wi-Fi"), "ael_connection", "wi-fi"],
];

for (const [category, input, key, query] of cases) {
  test("electronics " + category + " uses published answers for " + key + " in results and counts", async t => {
    const values = input.options.length ? [input.options[0].index, input.options[0].value] : [category === "68" ? "8000" : "15,6"];
    const data = [...new Set(values), undefined].map((value, i) => ({
      id: i + 1, category_id: Number(category), title: "Cihaz", ad_type: "offer", price: 555,
      fields: value ? [{ field_id: input.id, value }] : [],
    }));
    t.mock.method(globalThis, "fetch", async (url: string) =>
      Response.json({ success: true, data: String(url).includes("/form-elements/") ? { form_elements: [input] } : data }));
    const filters = parseFilters({ category, [key]: query, price_from: "555", price_to: "555" });
    const result = await getListingResults("", filters, []);
    assert.deepEqual(result.items.map(item => item.id), data.slice(0, -1).map(item => String(item.id)));
    assert.equal((await getListingResults("", filters, [], { countOnly: true })).count, result.items.length);
  });
}

test("known model fills only missing fixed specifications and respects contrary seller evidence", () => {
  const fields = [field(267, "Ekran diaqonalı, düym"), field(160, "Əməliyyat sistemi", "android", "Android")];
  const matches = (title: string, query: Record<string, string>, formFieldValues = {}, description = "") => {
    const filters = parseFilters({ category: "65", ...query });
    const item = { title, description, formFieldValues };
    return matchesDiscovery(item, filters, electronicsInventory(filters, fields).discovery(item));
  };
  const phone = "iPhone 13 Pro Max 128 GB";
  assert(matches(phone, { adx_os: "ios", adx_display_panel: "oled", rdx_frequency: "120~120", rdx_diagonal: "6.7~6.7" }));
  assert(!matches(phone, { adx_os: "ios" }, { 160: "android" }));
  assert(!matches(phone, { rdx_diagonal: "6.7~6.7" }, { 267: "6.1" }));
  assert(!matches(phone, { adx_mobile_network: "5g" }, {}, "5G dəstəyi yoxdur"));
  assert(!matches(phone, { adx_display_panel: "oled" }, {}, "Ekran texnologiyası: LCD"));
  assert(!matches("iPhone 13", { rdx_frequency: "120~120" }));
  assert(!matches("Xiaomi Redmi Note 12 Pro", { adx_mobile_network: "5g" }));
  assert(!matches("Samsung", { adx_os: "android" }));
  assert(!matches("iPhone 13 üçün qab", { adx_os: "ios" }));
  assert(!matches("iPhone 13 kopiya", { adx_os: "ios" }));
  assert(!matches("iPhone 13 və ya 14", { rdx_diagonal: "6~7" }));
  assert(!matches(phone, { rdx_battery: "1~9000" }));
});

test("legacy catch-all hides test facets and retains active filters for removal", () => {
  const facets = [1, 2].map(id => ({ id, title: "Test", kind: "options" as const }));
  assert.equal(listingFilterFields({ categoryId: "30" }, facets, {}).nativeFacets.length, 0);
  assert.deepEqual(listingFilterFields({ categoryId: "30", attrs: { 2: ["a"] } }, facets, {}).nativeFacets.map(f => f.id), [2]);
});

test("posting respects product type and unit labels when the server omits codes", () => {
  const monitor = [field(48, "Məhsul kateqoriyası"), field(283, "Ekran ölçüsü, düym"), field(172, "RAM növü")];
  assert.deepEqual(relevantFields("67", monitor, { 48: "7396" }).map(f => f.id), [48, 172]);
  assert.deepEqual(relevantFields("67", monitor, { 48: "7395" }).map(f => f.id), [48, 283]);
  const tv = [field(55, "Məhsul kateqoriyası"), field(58, "Diaqonal"), field(59, "Smart?")];
  assert.deepEqual(relevantFields("72", tv, { 55: "25788" }).map(f => f.id), [55]);
  const tablet = [field(337, "Şəbəkə", "Wi-Fi"), field(44, "Sim-kart")];
  assert.deepEqual(relevantFields("78", tablet, { 337: "Wi-Fi" }).map(f => f.id), [337]);
});

test("every suggested model yields the same specifications in the title and in the seller form", () => {
  const inventory = electronicsInventory({ categoryId: "65" }, []);
  for (const brand of ["Apple", "Samsung", "Xiaomi", "Honor", "Huawei"]) {
    for (const model of phoneModels(brand)) {
      const expected = phoneFilterDefaults(brand, model);
      assert.ok(expected.diagonal, model);
      const title = brand + " " + model + " 128GB";
      assert.deepEqual(inventory.discovery({ title }).defaults, expected, title);
      assert.deepEqual(inventory.discovery({ title: "Telefon", formFieldValues: { 41: brand, 13: model } }).defaults, expected, model);
    }
  }
});

test("a submitted RAM option wins over model defaults and descriptive text", () => {
  const catalog = [{ ...field(999, "Operativ yaddaş", "12", "12 GB"), code: "attr_el_ram__65" }];
  const item = { title: "Samsung Galaxy S23 128GB", adType: "offer" as const, formFieldValues: { 999: "12" } };
  const inventory = electronicsInventory(parseFilters({ category: "65", ael_ram: "12-gb" }), catalog);
  assert(inventory.matches(item));
  assert(inventory.matches({ ...item, description: "8 GB RAM" }));
  assert.deepEqual(inventory.options([item]).el_ram.map(o => o.value), ["12-gb"]);
});

test("an accessory declared without a topic belongs to accessories, not the catch-all", () => {
  const item = { title: "Test", formFieldValues: { 152: "case" } };
  const catalog = [field(152, "Telefon aksesuarı", "case", "Telefon qabı")];
  const evidence = electronicsInventory({ categoryId: "30" }, catalog).discovery(item);
  const filter = (value: string) => parseFilters({ category: "30", adx_topic: value });
  assert(matchesDiscovery(item, filter("phone-cases"), evidence));
  assert(!matchesDiscovery(item, filter("other"), evidence));
});
