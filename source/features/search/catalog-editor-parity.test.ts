import assert from "node:assert/strict";
import { test } from "node:test";
import type { ListingFieldOption } from "@/features/listings/edit-api";
import { catalogFilters, catalogMatcher } from "./catalog-filters";
import { descriptionAttributes } from "@/features/listings/description-attributes";
import { appendAttribute } from "@/features/listings/description-attributes.fixture";
import { listingFilterFields } from "@/features/listings/listing-filter-fields";
import { supportedEditorFields } from "@/features/listings/listing-editor-fields";
import { matchesDiscovery } from "./discovery-filters";
import { readServiceSlots } from "./service-slots";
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

test("a posting detail alone matches its own category and the parent shortcut", () => {
  for (const [root, category, topic, id] of [
    ["6", "34", "wedding", "wedding_item"], ["6", "111", "wedding", "wedding_item"],
    ["6", "114", "wedding", "wedding_item"], ["8", "36", "stationery", "stationery"],
    ["24", "52", "medical", "medical"],
  ]) {
    const fields = descriptionAttributes(category, {}, "offer", [8, 9]);
    const detail = fields.find(control => control.id === id);
    const shortcut = fields.find(control => control.id === "topic");
    assert(detail?.choices && shortcut?.choices?.[topic]);
    const keys: string[] = Object.keys(detail.choices);
    for (const scope of [root, category]) {
      const filter = parseFilters({ category: scope, adx_topic: topic });
      assert.deepEqual(filter.attrs?.dx_topic, [topic]);
      assert(matchesDiscovery({ title: "", description: shortcut.format(topic) }, filter));
      for (const key of keys) {
        const selection = parseFilters({ category: scope, adx_topic: topic, ["adx_" + id]: key });
        assert.deepEqual(selection.attrs?.["dx_" + id], [key]);
        const description: string | undefined = appendAttribute("", detail, key).next;
        assert(description && matchesDiscovery({ title: "", description }, selection), scope + "/" + key);
      }
    }
  }
});

test("wedding choices follow the clothing and accessory selections in both forms", () => {
  for (const [category, id, value, expected] of [
    ["111", 94, "3932", ["dress", "shoes"]], ["111", 94, "3938", ["suit"]],
    ["114", 103, "7384", ["tray"]], ["114", 103, "35702", ["veil"]],
    ["114", 103, "7381", ["tray", "veil"]], ["114", 103, "7382", []],
  ] as const) {
    const fields = descriptionAttributes(category, { [id]: value }, "offer", [id]);
    assert.deepEqual(Object.keys(fields.find(item => item.id === "wedding_item")?.choices ?? {}), expected);
    const attrs = parseFilters({ category, ["aform_" + id]: value, adx_topic: "wedding", adx_wedding_item: "dress,suit,shoes,tray,veil" }).attrs;
    assert.deepEqual(attrs?.dx_wedding_item ?? [], expected);
    assert.equal(!!attrs?.dx_topic, expected.length > 0);
  }
  for (const category of ["112", "113", "115", "116", "117", "118", "120", "127"]) {
    const attrs = parseFilters({ category, adx_topic: "stationery,wedding", adx_stationery: "folder", adx_wedding_item: "dress" }).attrs;
    assert.deepEqual(attrs, {});
  }
});

test("appliance sizes follow the native type and other animals inherit the sex filter", () => {
  for (const [value, key, option] of [["3894", "fridge_layout", "side"], ["3893", "dishwasher_size", "compact"]]) {
    const fields = descriptionAttributes("117", { 105: value }, "offer", [105]);
    const related = fields.filter(item => ["fridge_layout", "dishwasher_size"].includes(item.id));
    assert.deepEqual(related.map(item => item.id), [key]);
    const selection = parseFilters({ category: "117", aform_105: value, adx_fridge_layout: "side", adx_dishwasher_size: "compact" });
    assert.deepEqual(selection.attrs, { form_105: [value], ["dx_" + key]: [option] });
    assert(matchesDiscovery({ title: "", description: related[0].format(option) }, selection));
  }
  const sex = descriptionAttributes("164", {}, "offer", [9]).find(item => item.id === "animal_sex");
  assert(sex);
  assert(matchesDiscovery({ title: "", description: sex.format("male") }, parseFilters({ category: "22", adx_animal_sex: "male" })));
});

test("general services use the editor's explicit condition and delivery answers", () => {
  const inputs = supportedEditorFields("32", [field(8), field(9)]);
  assert.deepEqual(inputs.map(input => input.id), [8, 9]);
  const service = serviceInventory(parseFilters({ category: "32", asrv_condition: "0", asrv_delivery: "1" }), inputs);
  const item = { title: "Tam yeni. Çatdırılma yoxdur", formFieldValues: { 8: 0, 9: 1 } };
  assert(service.matches(item));
  assert(!service.matches({ ...item, formFieldValues: { 8: 1, 9: 1 } }));
  assert(!service.matches({ ...item, formFieldValues: { 8: 0, 9: 0 } }));
  assert(!service.matches({ ...item, adType: "wanted" }));
});

test("all service categories show availability only for real future slots on offers", () => {
  const interval = { starts_at: "2099-04-22T10:00:00+04:00", ends_at: "2099-04-22T11:00:00+04:00", available: true };
  const offer = { title: "Xidmət", serviceSlots: readServiceSlots([interval]) };
  const unavailable = [
    { title: "Zəng saatları 10:00–11:00", description: "Boş tarix və saat: 22.04.2099" },
    { ...offer, adType: "wanted" as const },
    { ...offer, serviceSlots: readServiceSlots([{ ...interval, available: false }]) },
    { ...offer, serviceSlots: [{ start: 1, end: 2 }] },
  ];
  for (const categoryId of ["32", ...Array.from({ length: 26 }, (_, i) => String(i + 85))]) {
    const inventory = serviceInventory({ categoryId });
    const slot = (serviceOptions: ReturnType<typeof inventory.options>) =>
      listingFilterFields({ categoryId }, [], { serviceOptions }).serviceControls.find(control => control.key === "asrv_slot");
    assert(!serviceEditorFields(categoryId).some(control => control.id === "srv_slot"));
    assert(slot(inventory.options([offer])));
    assert.equal(slot(inventory.options(unavailable)), undefined, categoryId);
  }
});
