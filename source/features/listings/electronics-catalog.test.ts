import { test } from "node:test";
import assert from "node:assert/strict";
import { deviceBrands, deviceTitles, productKinds } from "./electronics-catalog";
import { modelSuggestions } from "./posting-models";
import { cataloguePhoneModel, phoneDefaults } from "./phone-specifications";
import { electronicsInventory } from "@/features/search/electronics-filters";
import { parseFilters } from "@/features/search/filter-url";
import phones from "./phone-models.json";

test("every catalogue brand resolves complete names without borrowing factory data", () => {
  for (const brand of Object.keys(phones)) {
    const choices = modelSuggestions("65", brand);
    assert.ok(choices.length, brand);
    for (const model of choices) {
      assert.equal(cataloguePhoneModel(brand, model), model, brand + " " + model);
    }
  }
  assert.equal(cataloguePhoneModel("Google", "Google Pixel 9 Pro 128 GB"), "Pixel 9 Pro");
  assert.equal(cataloguePhoneModel("Google", "Pixel 9 Pro üçün qab"), undefined);
  assert.equal(cataloguePhoneModel("Samsung", "Pixel 9 Pro"), undefined);
  assert.equal(cataloguePhoneModel("OPPO", "Reno12"), "Reno12");
  assert.deepEqual(modelSuggestions("65", "unlisted"), []);
  const options = ["Marka", "Model"].map((title, i) => ({ title, id: i ? 13 : 41, required: true,
    type: "field", min: null, max: null, placeholder: null, options: [] }));
  assert.equal(phoneDefaults("65", options, { 41: "Google", 13: "Pixel 9 Pro" }), undefined);
});

test("watches, bands, tablets and readers offer their own choices and allow unknown brands", () => {
  for (const [id, kind] of [["76", "Smart saatlar"], ["76", "Smart qolbaqlar"], ["78", "Planşetlər"], ["78", "Elektron kitablar"]]) {
    const brands = deviceBrands(id, kind);
    assert.ok(brands.length);
    for (const b of brands) assert.ok(modelSuggestions(id, b, kind).length, b);
    assert.deepEqual(modelSuggestions(id, "Other", kind), []);
  }
  assert.ok(modelSuggestions("76", "Samsung", "Smart saatlar").includes("Galaxy Watch7"));
  assert.ok(!modelSuggestions("76", "Samsung", "Smart qolbaqlar").includes("Galaxy Watch7"));
  assert.ok(modelSuggestions("78", "Amazon", "Elektron kitablar").includes("Kindle Paperwhite"));
  assert.deepEqual(modelSuggestions("78", "Apple", "Aksesuarlar"), []);
  assert.ok(deviceBrands("66", "Qulaqlıqlar").includes("JBL"));
  assert.ok(deviceBrands("72", "Televizorlar").includes("LG"));
  assert.ok(productKinds("70", "Oyun konsolları").includes("PlayStation 5"));
  assert.deepEqual(productKinds("70", "Kompüter oyunları"), []);
});

test("forms with no separate model keep suggestions scoped to product and brand", () => {
  for (const [id, kind, brand] of [["30","Dronlar",""], ["67","Monitorlar və ekranlar","LG"],
    ["68","Web kameralar","Logitech"], ["69","","Lenovo"], ["72","Televizorlar","Samsung"],
    ["73","Routerlər","TP-Link"], ["74","Printerlər","Epson"], ["75","Fotoaparatlar","Canon"], ["77","","Dell"]]) {
    const titles = deviceTitles(id, kind, brand);
    assert.ok(titles.length && titles.every(t => t.startsWith(brand)), id);
  }
  assert.deepEqual(deviceTitles("71", "", ""), []);
});

test("models survive brand and model filters without losing a Plus or a 5G suffix", () => {
  const items = ["Galaxy S24", "Galaxy S24+", "Galaxy S24 Ultra"].map(model => ({
    title: "Telefon", formFieldValues: { 41: "Samsung", 13: model },
  }));
  const browse = (model: string) => electronicsInventory(parseFilters({category: "65", ael_brand: "samsung", ael_model: model}), []);
  assert.deepEqual(items.filter(browse("galaxy-s24-plus").matches), [items[1]]);
  assert.deepEqual(items.filter(browse("galaxy-s24").matches), [items[0]]);
  const pixel = { title: "Google Pixel 9 Pro 128 GB", formFieldValues: { 41: "Google" } };
  assert.equal(electronicsInventory({categoryId: "65"}, []).options([pixel]).el_model[0].label, "Pixel 9 Pro");
});
