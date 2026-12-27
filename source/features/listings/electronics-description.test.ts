import assert from "node:assert/strict";
import { test } from "node:test";
import { electronicsInventory } from "@/features/search/electronics-filters";
import { parseFilters } from "@/features/search/filter-url";
import { descriptionAttributes } from "./description-attributes";
import { appendAttribute } from "./description-attributes.fixture";

const fields = (category: string, values: Record<number, string> = {}) =>
  descriptionAttributes(category, values, "offer", Object.keys(values).map(Number)).filter(field => field.id.startsWith("el_"));

test("each electronics suggestion produces a matching search option with the same label", () => {
  for (const category of ["33", "35", "65", "67", "68", "69", "70", "73", "74", "75", "77", "78"]) {
    const catalog = electronicsInventory({ categoryId: category }, []);
    for (const field of fields(category)) {
      for (const [key, label] of Object.entries(field.choices ?? {})) {
        const description = appendAttribute("Məlumat", field, key).next;
        assert.ok(description);
        const item = { title: "Elan", description };
        const options = catalog.options([item])[field.id];
        assert.deepEqual(options.map(choice => choice.label), [label], category + " " + description);
        const filters = parseFilters({ category, ["a" + field.id]: options[0].value });
        assert.ok(filters.attrs?.[field.id]);
        assert.ok(electronicsInventory(filters, []).matches(item));
      }
    }
  }
});

test("laptop configuration stays searchable as a single short description", () => {
  const controls = fields("69", { 50: "ASUS" });
  let description = "";
  for (const [key, value] of Object.entries({ storage: "512 GB", ram: "16", cpu: "Intel Core i5", cpucode: "I5 1135g7", gpu: "Intel Iris Xe", screen: "15,6" })) {
    const field = controls.find(option => option.id === "el_" + key)!;
    const { next } = appendAttribute(description, field, value);
    assert.ok(next);
    description = next;
  }
  assert.ok(description.length <= 200);
  const query = parseFilters({ category: "69", ael_storage: "512-gb", ael_ram: "16-gb", ael_cpu: "i5", ael_cpucode: "i5-1135g7", ael_gpu: "intel-iris-xe", ael_screen: "15-6" });
  assert.ok(electronicsInventory(query, []).matches({ title: "Elan", description }));
  assert.ok(appendAttribute("", controls.find(field => field.id === "el_cpucode")!, "i5-1234U\nRAM: 8 GB").error);
  assert.ok(appendAttribute("", controls.find(field => field.id === "el_screen")!, "45").error);
});

test("product choices limit suggestions and RAM alone never supplies phone storage", () => {
  assert.deepEqual(fields("67", { 48: "7399" }).map(f => f.id), ["el_brand"]);
  assert.deepEqual(fields("75", { 62: "3982" }).map(f => f.id), ["el_brand", "el_camerasystem"]);
  assert.deepEqual(fields("74", { 61: "3977" }).map(f => f.id), ["el_brand"]);
  assert.deepEqual(fields("78", { 66: "3976", 44: "0" }).map(f => f.choices), [{ "Wi-Fi": "Wi-Fi" }]);
  assert.deepEqual(fields("78", { 66: "3976", 44: "SIM-kartsız" }).map(f => f.choices), [{ "Wi-Fi": "Wi-Fi" }]);
  const screen = fields("67", { 48: "7395" }).find(f => f.id === "el_screen")!;
  const description = appendAttribute("", screen, "23,8 düym").next;
  assert.ok(electronicsInventory({ categoryId: "67", attrs: { el_screen: ["23-8"] } }, []).matches({ title: "Elan", description }));
  assert.deepEqual(electronicsInventory({ categoryId: "33" }, []).options([{ title: "Elan", description: "RAM: 8 GB" }]).el_storage, []);
});
