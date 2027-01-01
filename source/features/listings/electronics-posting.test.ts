import assert from "node:assert/strict";
import { test } from "node:test";
import type { ListingFieldOption } from "./edit-api";
import { electronicsLayout } from "./electronics-posting";
import { initialEditorDraft, listingEditorValues, listingPayload } from "./listing-editor-draft";
import { groupPostingFields, splitSaleFields, visiblePostingFields } from "./posting-fields";
import { postingCombination, postingDetailGroups } from "./posting-steps";

function field(id: number, options: string[] = [], code?: string): ListingFieldOption {
  return { id, title: String(id), code, required: false, type: options.length ? "select" : "field",
    min: null, max: null, placeholder: null,
    options: options.map(index => ({ index, value: index, disabled: false })) };
}

test("all electronics layouts preserve every field, including new and newly required fields", () => {
  for (const category of ["30","65","66","67","68","69","70","71","72","73","74","75","76","77","78"]) {
    const layout = electronicsLayout(category);
    assert.ok(layout);
    const ids = new Set([8, 9, 154, 155, 999, ...layout.groups.flatMap(group => group.ids)]);
    const fields = [...ids].map(id => [8, 9].includes(id) ? { ...field(id), type: "checkbox" } : field(id));
    const required = fields.at(-1)!;
    required.required = true;
    const { product, terms, shipping } = splitSaleFields(fields);
    const { main, extra } = groupPostingFields(product, category);
    assert.ok(main.includes(required));
    const { basic, sections } = postingDetailGroups(category, extra);
    const shown = [...main, ...terms, ...shipping, ...basic, ...sections.flatMap(group => group.fields)];
    assert.equal(shown.length, fields.length);
    assert.deepEqual(new Set(shown), new Set(fields));
    assert.deepEqual(terms.map(f => f.id), [8, 9]);
    assert.deepEqual(shipping.map(f => f.id), [155, 154]);
  }
});

test("a lone applicable specification needs no extra disclosure", () => {
  const ram = field(172);
  assert.deepEqual(postingDetailGroups("67", [ram]), { basic: [ram], sections: [] });
});

test("a category shortcut supplies the published topic only when supported", () => {
  const draft = initialEditorDraft([], undefined, "30");
  const fields = [field(151, ["phone-cases", "phone-parts"], "attr_topic__30"),
    field(152, ["case"], "attr_phone_accessory"), field(153, ["screen"], "attr_phone_part")];
  draft.fieldValues = { 152: "case", 153: "screen" };
  for (const [topic, id, value] of [["phone-cases", 152, "case"], ["phone-parts", 153, "screen"]] as const) {
    draft.postingTopic = topic;
    const editor = listingEditorValues(draft, "offer", fields);
    assert.deepEqual(editor.editorFieldOptions.map(f => f.id), [id]);
    const payload = listingPayload(editor, { traceId: "test", images: [], normalizedPrice: "10",
      videoValue: { video: null, busy: false, removed: false } });
    assert.deepEqual(payload.fields, [{ field_id: 151, value: topic }, { field_id: id, value }]);
  }
  fields[0].options[1].disabled = true;
  assert.ok(listingEditorValues(draft, "offer", fields).editorFieldOptions.includes(fields[0]));
});

test("tablet brand follows product choice, saved answers remain visible", () => {
  const fields = [66,35].map(id => ({ ...field(id), required: true }));
  assert.deepEqual(visiblePostingFields("78", fields, () => ""), fields.slice(0,1));
  assert.deepEqual(visiblePostingFields("78", fields, f => f.id === 35 ? "Apple" : ""), fields);
  assert.deepEqual(visiblePostingFields("78", fields, f => f.id === 66 ? "tablet" : ""), fields);
});

test("headphones support a shortcut as well as custom product and connection values", () => {
  const draft = initialEditorDraft([], undefined, "66");
  const fields = [45,46,47].map(id => ({ ...field(id), required: true }));
  draft.fieldValues = { 45: "Qulaqlıqlar", 46: "Qulaqlıq", 47: "Bluetooth" };
  const editor = listingEditorValues(draft, "offer", fields);
  assert.equal(postingCombination(editor, fields)?.selected, 0);
  draft.fieldValues[47] = "USB-C";
  assert.ok(postingCombination(editor, fields)?.custom);
});
