import test from "node:test";
import assert from "node:assert/strict";
import { matchesDiscovery } from "@/features/search/discovery-filters";
import { attributeOptions, attributeProblem } from "./attribute-options";
import type { ListingFieldOption } from "./edit-api";
import { attributeLine, withFieldLines } from "./form-attributes";
import { initialEditorDraft, listingEditorValues, listingPayload } from "./listing-editor-draft";
import { toListing } from "./listing-row";

const input = (id: number, code: string | undefined, title: string, choices: Record<string, string> = {}): ListingFieldOption => ({
  id, code, title, type: Object.keys(choices).length ? "select" : "field", required: false, placeholder: null, min: null, max: null,
  options: Object.entries(choices).map(([index, value]) => ({ index, value, disabled: false })),
});
const topic = input(500, "attr_topic__30", "Mövzu", { "phone-parts": "Telefon ehtiyat hissələri", drones: "Dronlar" });
const part = input(501, "attr_phone_part", "Telefon detalı", { screen: "Ekran", battery: "Akkumulyator" });
const ids = (options: ListingFieldOption[]) => options.map(option => option.id);

test("a published answer is found by the filter of the site and never shown in the description", () => {
  const item = toListing({ id: 1, id_slug: "a-1", title: "Telefon", description: "Yaxşı", price: 1, image: "", category_id: 65, ad_type: "offer",
    fields: [{ field_id: 9, key_name: "catdirilma", title: "Çatdırılma", type: "checkbox", value: "1" },
      { field_id: 700, key_name: "attr_camera_mp", title: "Kamera, MP", type: "field", value: "48" }] }, "Bakı");
  assert.equal(item.description, "Yaxşı");
  assert.equal(item.fieldLines, "Kamera: 48 MP");
  const filters = (min: string) => ({ categoryId: "65", ranges: { dx_camera_mp: { min } } });
  assert.ok(matchesDiscovery(withFieldLines(item), filters("48")));
  assert.equal(matchesDiscovery(withFieldLines(item), filters("49")), false);
});

test("units follow the notation of the filters, commas of a choice stay", () => {
  const line = (key_name: string, title: string, type: string, value: string) => attributeLine({ key_name, title, type, value });
  assert.equal(line("attr_tire_profile", "Profil, %", "field", "55"), "Profil: 55%");
  assert.equal(line("attr_outlet_discount", "Endirim, %", "field", "20"), "Endirim: 20 %");
  assert.equal(line("attr_x", "Qaz, su", "select", "Var"), "Qaz, su: Var");
  assert.equal(line("marka", "Marka", "select", "BMW"), undefined);
});

test("dependent attributes wait for the matching answer, options added in the panel stay", () => {
  const show = (values: Record<number, string>) => ids(attributeOptions("30", [topic, part], values, "offer").options);
  assert.deepEqual(show({}), [500]);
  assert.deepEqual(show({ 500: "drones" }), [500]);
  assert.deepEqual(show({ 500: "phone-parts" }), [500, 501]);
  const extended = { ...topic, options: [...topic.options, { index: "new", value: "Yeni mövzu", disabled: false }] };
  assert.ok(attributeOptions("30", [extended], {}, "offer").options[0].options.some(option => option.index === "new"));
  assert.deepEqual(ids(attributeOptions("30", [topic, input(8, undefined, "Yeni")], {}, "lost").options), [8]);
});

test("floors and measurements are checked before sending", () => {
  const options = [input(1, "attr_floor__82", "Mərtəbə"), input(2, "attr_building_floors", "Binanın mərtəbə sayı")];
  const { fields } = attributeOptions("79", options, {}, "offer");
  assert.equal(attributeProblem(options, fields, { 1: "3", 2: "5" }), undefined);
  assert.ok(attributeProblem(options, fields, { 1: "6", 2: "5" }));
  assert.ok(attributeProblem(options, fields, { 1: "0" }));
});

test("a topic chosen with the category is sent as a field and restored on edit", () => {
  const draft = { ...initialEditorDraft([], undefined, "30"), postingTopic: "phone-parts" };
  draft.data = { ...draft.data, city: "1", description: "Ekran" };
  const values = listingEditorValues(draft, "offer", [topic, part]);
  assert.deepEqual(ids(values.editorFieldOptions), [501]);
  const payload = listingPayload(values, { images: [], traceId: "t", normalizedPrice: "1", videoValue: { video: null, autoplay: false, removed: false, busy: false } });
  assert.equal(payload.description, "Ekran");
  assert.deepEqual(payload.fields, [{ field_id: 500, value: "phone-parts" }]);
  const saved = { categoryId: 30, description: "Ekran", fields: [{ field_id: 500, value: "Telefon ehtiyat hissələri" }] };
  assert.equal(initialEditorDraft([topic], saved as unknown as Parameters<typeof initialEditorDraft>[1]).postingTopic, "phone-parts");
});
