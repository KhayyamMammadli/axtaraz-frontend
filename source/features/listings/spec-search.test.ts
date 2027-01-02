import assert from "node:assert/strict";
import { test } from "node:test";
import type { Listing } from "./data";
import { specSearchLinks } from "./spec-search";

const basic: Listing = { id: "sample", title: "", slug: "", location: "Bakı", image: "", price: "", age: "" };
function query(href: string) {
  return Object.fromEntries(new URL(href, "https://axtar.az").searchParams);
}

test("category paths are available without specs and never reveal precise addresses", () => {
  for (let id = 1; id <= 166; id++) {
    const category = String(id);
    const links = specSearchLinks({ ...basic, categoryId: category, address: "private", phone: "private",
      specs: [{ label: "Telefon nömrəsi", value: "private", fieldId: 54 }] });
    assert.deepEqual(query(links.Kateqoriya), { category });
    if (id !== 84) assert.deepEqual(query(links.Şəhər), { category, location: "Bakı" });
    assert(!JSON.stringify(links).includes("private"));
  }
  assert.deepEqual(specSearchLinks(basic), {});
});

test("phone storage stays scoped to the model and brand regardless of spec order", () => {
  const links = specSearchLinks({ ...basic, categoryId: "65", title: "Apple iPhone 15 Pro 256 GB", specs: [
    { label: "Yaddaş", value: "256 GB" }, { label: "Model", value: "iPhone 15 Pro" }, { label: "Marka", value: "Apple" },
  ] });
  assert.deepEqual(query(links.Yaddaş), { category: "65", ael_brand: "apple", ael_model: "iphone-15-pro", ael_storage: "256-gb" });
  assert.deepEqual(query(links.Marka), { category: "65", ael_brand: "apple" });
});

test("car year retains the make and model and rental periods retain the rental transaction", () => {
  const car = specSearchLinks({ ...basic, categoryId: "57", title: "Toyota Prius 2014", specs: [
    { label: "Marka", value: "Toyota", fieldId: 12, optionIndex: "3841" },
    { label: "Model", value: "Prius", fieldId: 13 }, { label: "Buraxılış ili", value: "2014", fieldId: 20 },
  ] });
  assert.deepEqual(query(car["Buraxılış ili"]), { category: "57", a12: "3841", a13: "prius", r20: "2014~2014" });
  const apartment = specSearchLinks({ ...basic, categoryId: "79", specs: [
    { label: "Kirayə müddəti", value: "Aylıq", fieldId: 70 }, { label: "Otaq sayı", value: "3", fieldId: 73 },
  ] });
  assert.deepEqual(query(apartment["Kirayə müddəti"]), { category: "79", a69: "3724", a70: "monthly" });
  assert.deepEqual(query(apartment["Otaq sayı"]), { category: "79", a73: "3" });
});

test("catalog choices stay in scope and false choices survive the link", () => {
  const choices = specSearchLinks({ ...basic, categoryId: "117", specs: [
    { label: "Texnika növü", fieldId: 105, value: "Aspirator", optionIndex: "3894" },
    { label: "Çatdırılma", value: "Yoxdur" },
  ] });
  assert.deepEqual(query(choices["Texnika növü"]), { category: "117", aform_105: "3894" });
  assert.deepEqual(query(choices.Çatdırılma), { category: "117", aform_9: "0" });
  const job = specSearchLinks({ ...basic, categoryId: "165", specs: [
    { label: "Distant iş", fieldId: 144, value: "Xeyr" },
  ] });
  assert.deepEqual(query(job["Distant iş"]), { category: "165", aform_144: "0" });
});
