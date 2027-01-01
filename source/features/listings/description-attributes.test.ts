import { matchesLostItem } from "@/features/search/lost-item-filters";
import { phoneMemory } from "@/features/search/phone-specs";
import test from "node:test";
import assert from "node:assert/strict";
import { discoveryFields, matchesDiscovery } from "@/features/search/discovery-filters";
import { descriptionAttributes } from "./description-attributes";
import { appendAttribute } from "./description-attributes";

test("editor choices and measurements are found by the corresponding discovery filter", () => {
  let checked = 0;
  for (let id = 28; id <= 166; id++) {
    const categoryId = String(id);
    const fields = descriptionAttributes(categoryId, {}, "offer", []);
    assert.equal(new Set(fields.map(field => field.id)).size, fields.length);
    for (const spec of discoveryFields(categoryId)) {
      const field = fields.find(f => f.id === spec.id);
      if (!field) continue;
      const key = "dx_" + spec.id;
      for (const value of Object.keys(field.choices ?? { 12: true })) {
        const { next } = appendAttribute("Məlumat", field, value);
        assert.ok(next);
        const item = { title: "Elan", description: next, adType: "offer" as const, priceAmount: 10 };
        const filters = field.choices ? { attrs: { [key]: [value] } } : { ranges: { [key]: { min: "12", max: "12" } } };
        assert.ok(matchesDiscovery(item, { categoryId, ...filters }), categoryId + " " + next);
        if (!field.choices) assert.equal(matchesDiscovery(item, { categoryId, ranges: { [key]: { min: "13" } } }), false);
        checked++;
      }
    }
  }
  assert.ok(checked > 1700);
});

test("incompatible delivery and an invalid floor are rejected", () => {
  const field = descriptionAttributes("79", {}, "offer", []).find(field => field.id === "floor")!;
  const full = "Ə".repeat(3000);
  assert.equal(appendAttribute(full, field, "1").next, full + "\nMərtəbə: 1");
  assert.equal(appendAttribute("Mərtəbə: 3", field, "1").next, undefined);
  assert.equal(appendAttribute("", field, "0").next, undefined);
  assert.equal(appendAttribute("Mənzil", field, "2").next, "Mənzil\nMərtəbə: 2");
  const noDelivery = descriptionAttributes("65", { 9: "0" }, "offer", [9]);
  assert.equal(noDelivery.some(field => field.id === "delivery_fee"), false);
});

test("lost item types and phone RAM use visible, searchable wording", () => {
  const lost = descriptionAttributes("116", {}, "lost", []);
  for (const field of lost) {
    for (const key of Object.keys(field.choices ?? {})) {
      const description = appendAttribute("", field, key).next;
      assert.ok(description);
      assert.ok(matchesLostItem({ title: "", description }, { [field.id]: [key] }));
    }
  }
  assert.equal(lost.length, 2);
  const ram = descriptionAttributes("65", {}, "offer", [43]).find(field => field.id === "el_ram")!;
  const { next } = appendAttribute("", ram, "8");
  assert.ok(next);
  assert.equal(phoneMemory("", next.toLowerCase(), "128 GB").ram, "8 GB");
});

test("the transaction removes irrelevant attributes", () => {
  const rental = descriptionAttributes("79", { 69: "3724" }, "offer", [69]);
  assert.ok(rental.some(field => field.id === "furnished"));
  assert.ok(!rental.some(field => field.id === "property_terms" || field.id === "property_financing"));
  const sale = descriptionAttributes("79", { 69: "3722" }, "offer", [69]);
  assert.ok(!sale.some(field => field.id === "furnished" || field.id === "topic"));
});
