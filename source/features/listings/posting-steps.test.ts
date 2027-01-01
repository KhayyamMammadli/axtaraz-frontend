import assert from "node:assert/strict";
import { test } from "node:test";
import type { ListingFieldOption } from "./edit-api";
import { initialEditorDraft, listingEditorValues, listingPayload } from "./listing-editor-draft";
import { postingCombination, postingDetailGroups, withPostingTitle } from "./posting-steps";

function field(id: number, title: string): ListingFieldOption {
  return { id, title, type: "field", required: true, min: 1, max: 255, placeholder: null, options: [] };
}

const names: Record<number, string> = { 41: "Marka", 35: "Marka", 13: "Model", 138: "İxtisas" };
function editor(category: string, answers: Record<number, string>) {
  const draft = initialEditorDraft([], undefined, category);
  draft.fieldValues = answers;
  return listingEditorValues(draft, "offer", Object.keys(answers).map(k => field(+k, names[+k] ?? k)));
}

const payload = (values: ReturnType<typeof editor>) => listingPayload(values, {
  traceId: "test", images: ["sample.jpg"], normalizedPrice: "50",
  videoValue: { video: null, busy: false, removed: false },
});

test("the preview title reaches submission and never overwrites a custom title", () => {
  const examples: [string, Record<number, string>, string][] = [
    ["65", { 41: "Apple iPhone", 13: "iPhone 13", 43: "128 GB" }, "iPhone 13, 128 GB"],
    ["76", { 35: "Samsung", 13: "Galaxy Watch 6" }, "Samsung Galaxy Watch 6"],
    ["111", { 96: "Gündəlik don", 65: "M" }, "Gündəlik don, M"],
    ["66", { 35: "JBL", 46: "Dinamik" }, "JBL Dinamik"],
    ["119", { 46: "Betonqarışdıran", 107: "Elektrikli" }, "Betonqarışdıran, Elektrikli"],
    ["166", { 138: "Qrafik dizayner" }, "Qrafik dizayner"],
  ];
  for (const [category, answers, title] of examples) {
    const values = editor(category, answers);
    assert.equal(payload(withPostingTitle(values, false)).title_product, title);
    assert.equal(values.draft.data.title, "");
    assert.equal(withPostingTitle(values, true), values);
    values.draft.data.title = "Öz başlığım";
    const custom = listingEditorValues(values.draft, "offer", values.fieldOptions);
    assert.equal(payload(withPostingTitle(custom, false)).title_product, "Öz başlığım");
    values.draft.data.title = "";
    const wanted = listingEditorValues(values.draft, "wanted", values.fieldOptions);
    assert.equal(withPostingTitle(wanted, false), wanted);
  }
});

test("partial, overlong or unrelated details do not generate a title", () => {
  for (const values of [editor("66", { 46: "Dinamik" }), editor("166", { 138: "a".repeat(101) }),
      editor("119", { 107: "Elektrikli" }), editor("94", { 138: "Proqramçı" })]) {
    assert.equal(withPostingTitle(values, false), values);
  }
});

test("one selection sends two independent answers, with custom values and schema fallback", () => {
  for (const [category, parent, label, second] of [
    ["66", 45, "Dinamik və sabvuferlər", 47], ["119", 108, "Beton işləri üçün avadanlıq", 107],
  ] as const) {
    const values = editor(category, { [parent]: label, 46: "", [second]: "" });
    const pair = postingCombination(values, values.fieldOptions);
    assert.ok(pair);
    assert.equal(pair.selected, -1);
    const [a,b] = pair.choices[0];
    Object.assign(values.draft.fieldValues, { 46: a, [second]: b });
    assert.equal(postingCombination(values, values.fieldOptions)?.selected, 0);
    assert.deepEqual(payload(values).fields.filter(f => f.field_id !== parent),
      [{ field_id: 46, value: a }, { field_id: second, value: b }]);
    values.draft.fieldValues[46] = "Digər növ";
    assert.ok(postingCombination(values, values.fieldOptions)?.custom);
    pair.first.required = false;
    assert.equal(postingCombination(values, values.fieldOptions), undefined);
  }
});

test("nested details keep every field exactly once, and never collapse a requirement", () => {
  const fields = [267,268,270,271,272,265,266,999].map(id => ({ ...field(id, "Xüsusiyyət"), required: id === 267 }));
  const { basic, sections } = postingDetailGroups("65", fields);
  assert.deepEqual(basic.map(f => f.id), [267,999]);
  const all = [...basic, ...sections.flatMap(section => section.fields)];
  assert.equal(all.length, fields.length);
  assert.deepEqual(new Set(all), new Set(fields));
});
