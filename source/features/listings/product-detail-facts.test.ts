import assert from "node:assert/strict";
import { test } from "node:test";
import { memberSince, previousPrice, productFacts } from "./product-detail-facts";
import { productSpecs } from "./product-detail-specs";

const pricing = { id: 149, slug: "macbook-149", current: "1720", before: undefined, categoryId: "69", adType: "offer" };
const row = { id: 149, id_slug: pricing.slug, title: "MacBook", image: "", price: 1720, price_before: "2150", ad_type: "offer", status: "active" };

test("the previous price belongs to the same active offer at the same price", () => {
  assert.equal(previousPrice(pricing, [row]), 2150);
  assert.equal(previousPrice({ ...pricing, before: 1900 }, [row]), 1900);
  assert.equal(previousPrice({ ...pricing, before: 0 }, [row]), undefined);
  for (const change of [{ id: 150 }, { id_slug: "old" }, { status: "finished" }, { price: 1800 }, { price_before: 1600 }, { ad_type: "wanted" }]) {
    assert.equal(previousPrice(pricing, [{ ...row, ...change }]), undefined);
  }
  for (const change of [{ categoryId: "165" }, { adType: "lost" }, { adType: "wanted" }, { current: null }]) {
    assert.equal(previousPrice({ ...pricing, ...change, before: 2000 }), undefined);
  }
});

test("explicit seller choices override description text, including negative choices", async () => {
  const specs = await productSpecs("65", "Telefon", [{ field_id: 8, value: 0 }, { field_id: 9, value: false }]);
  const facts = productFacts("65", "Telefon", "Tam yeni. Çatdırılma var. Zəmanət verilmir.", specs, "offer");
  assert.deepEqual(facts, [
    { label: "Vəziyyət", value: "İşlənmiş" },
    { label: "Çatdırılma", value: "Yoxdur" },
    { label: "Zəmanət", value: "Yoxdur" },
  ]);
});

test("public text supplies model details without inferring configuration or warranty", () => {
  const facts = productFacts("65", "Samsung Galaxy S23 128GB", "6 ay işlənib, zəmanət qalıb.", [], "offer");
  assert.deepEqual(Object.fromEntries(facts.map(spec => [spec.label, spec.value])), {
    Marka: "Samsung", Model: "Galaxy S23", "Yaddaş": "128 GB", "Vəziyyət": "İşlənmiş", "Zəmanət": "Var",
  });
  assert(!productFacts("66", "JBL Flip 6", "12 saat batareya.", [], "offer").some(fact => fact.label === "Zəmanət"));
  assert.deepEqual(productFacts("65", "iPhone 15", "6 ay zəmanət.", [], "wanted"), []);
  assert.deepEqual(productFacts("165", "Telefon ustası", "6 ay zəmanət.", [], "offer"), []);
  assert.deepEqual(productFacts("98", "Təmir", "İşə 6 ay zəmanət verilir.", [], "offer"), [{ label: "Zəmanət", value: "6 ay" }]);
});

test("seller membership dates must be valid, published and in the past", () => {
  assert.match(memberSince("2025-11-16T10:51:35.000000Z") ?? "", /2025/);
  for (const value of [undefined, null, "", "unknown", "2999-01-01"]) assert.equal(memberSince(value), undefined);
});

test("like-new wording alone does not establish previous use", () => {
  for (const category of ["65", "68"]) {
    for (const text of ["Yeni vəziyyətdə.", "Yeni kimidir."]) {
      const facts = productFacts(category, "Logitech MX Master 3S siçan", text, [], "offer");
      assert(!facts.some(fact => fact.label === "Vəziyyət"));
    }
  }
});
