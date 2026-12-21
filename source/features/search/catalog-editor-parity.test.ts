import assert from "node:assert/strict";
import { test } from "node:test";
import type { ListingFieldOption } from "@/features/listings/edit-api";
import { catalogFilters, catalogMatcher } from "./catalog-filters";
import { appendAttribute, descriptionAttributes } from "@/features/listings/description-attributes";
import { parseFilters } from "./filter-url";
import { serviceEditorFields, serviceInventory } from "./service-filters";

function field(id: number, type = "checkbox"): ListingFieldOption {
  return { id, type, title: "Test", required: false, options: [], min: null, max: null, placeholder: null };
}

test("generic goods retain explicit condition and delivery filters even with no index facets", () => {
  for (const category of ["28", "34", "36", "37", "38", "39", "40", "41", "42", "43", "44", "45", "47", "49", "52", "53", "55"]) {
    const fields = catalogFilters(category, [field(8), field(9)]);
    const selection = parseFilters({ category, aform_8: "0", aform_9: "1" });
    assert.deepEqual(selection.attrs, { form_8: ["0"], form_9: ["1"] });
    const matches = catalogMatcher(selection, fields);
    assert(matches({ title: "", formFieldValues: { 8: 0, 9: 1 } }));
    assert(!matches({ title: "", formFieldValues: { 8: 1, 9: 1 } }));
    assert(!matches({ title: "", formFieldValues: { 8: 0, 9: 0 } }));
  }
  for (const category of ["46", "48", "51", "54"]) {
    assert.deepEqual(parseFilters({ category, aform_8: "1", aform_9: "0" }).attrs, {});
  }
});

test("sports uses active options from the same category field as the editor", () => {
  const fields = catalogFilters("28", [{ ...field(7, "select"), options: [
    { index: "222", value: "A", disabled: false }, { index: "333", value: "B", disabled: true },
  ] }]);
  const selection = parseFilters({ category: "28", aform_7: "222" });
  assert.deepEqual(selection.attrs, { form_7: ["222"] });
  assert.deepEqual(fields[0].options, { "222": "A" });
  const matches = catalogMatcher(selection, fields);
  assert(matches({ title: "", formFieldValues: { 7: "222" } }));
  assert(!matches({ title: "", formFieldValues: { 7: "333" } }));
});

test("every service description choice round-trips to its own filter without inferring another choice", () => {
  for (let id = 85; id <= 110; id++) {
    const category = String(id);
    const editor = descriptionAttributes(category, {}, "offer", []);
    for (const field of serviceEditorFields(category)) {
      const control = editor.find(option => option.id === field.id);
      assert(control);
      assert.notEqual(field.id, "srv_slot");
      for (const [key, label] of Object.entries(field.choices)) {
        const query = parseFilters({ category, ["a" + field.id]: key });
        assert.deepEqual(query.attrs?.[field.id], [key]);
        const inventory = serviceInventory(query);
        const description: string | undefined = appendAttribute("Məlumat.", control, key).next;
        assert.equal(description, "Məlumat.\n" + field.label + ": " + label);
        const row: { title: string; description: string } = { title: "Xidmət", description };
        assert(inventory.matches(row), `${category} / ${label}`);
        assert.deepEqual(inventory.options([row])[field.id]?.filter(option => option.count).map(option => option.value), [key]);
      }
    }
  }
  assert.deepEqual(serviceEditorFields("32"), []);
  assert.deepEqual(serviceEditorFields("165"), []);
  const warranty = serviceInventory({ categoryId: "88", attrs: { srv_warranty: ["yes"] } });
  assert(!warranty.matches({ title: "Təmir", description: "Zəmanət: Var deyil" }));
  assert(!warranty.matches({ title: "Təmir", description: "Zəmanət: Var", adType: "wanted" }));
});

test("service filters expose both checkbox states and respect disabled form choices", () => {
  const available = serviceInventory({ categoryId: "32" }, [field(8), field(9)]).options([]);
  for (const key of ["srv_condition", "srv_delivery"]) {
    assert.deepEqual(available[key]?.map(item => item.value).sort(), ["0", "1"]);
  }
  const inventory = serviceInventory({ categoryId: "87", attrs: { srv_type: ["7639"] } }, [
    { ...field(88, "select"), options: [{ index: "7639", value: "Təmir xidmətləri", disabled: true }] },
  ]);
  assert(!inventory.matches({ title: "Kosmetik təmir" }));
  assert(!inventory.matches({ title: "Təmir", formFieldValues: { 88: "7639" } }));
});

test("job remote status uses the same explicit answer in both catalog and editor", () => {
  for (const category of ["165", "166"]) {
    const fields = catalogFilters(category, [field(144)]);
    assert.deepEqual(fields[0].options, { "1": "Bəli", "0": "Xeyr" });
    const matches = catalogMatcher(parseFilters({ category, aform_144: "0" }), fields);
    assert(matches({ title: "İş", formFieldValues: { 144: "0" } }));
    assert(!matches({ title: "İş" }));
  }
});
