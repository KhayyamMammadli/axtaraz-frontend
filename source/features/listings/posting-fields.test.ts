import assert from "node:assert/strict";
import { test } from "node:test";
import type { ListingFieldOption } from "./edit-api";
import { initialEditorDraft, listingEditorValues, listingPayload } from "./listing-editor-draft";
import { documentPair, groupPostingFields, postingDestination, relevantFields, suggestedTitle, visiblePostingFields } from "./posting-fields";
import { modelSuggestions } from "./posting-models";

function field(id: number, title: string, options: string[] = [], code?: string): ListingFieldOption {
  return { id, title, code, required: false, type: options.length ? "select" : "text",
    min: null, max: null, placeholder: null, options: options.map(index => ({ index, value: index, disabled: false })) };
}

test("new shortcuts resolve only if the destination is available", () => {
  for (const [from, to] of [["33","65"],["37","117"],["42","56"],["116","48"]]) {
    assert.equal(postingDestination(from, [{ value: to }]), to);
    assert.equal(postingDestination(from, [{ value: from }]), from);
    assert.equal(initialEditorDraft([], undefined, from).data.category, from);
  }
});

test("required and essential controls are visible and each field occurs once", () => {
  const fields = [field(12,"Marka"), field(13,"Model"), field(14,"Əlavələr"), { ...field(15,"Kod"), required: true }];
  const { main, extra } = groupPostingFields(fields);
  assert.deepEqual(main.map(f => f.id), [12,13,15]);
  assert.deepEqual(extra, [fields[2]]);
  assert.deepEqual(groupPostingFields(extra).main, extra);
});

test("sale and rent omit inapplicable fields without deleting the draft", () => {
  const fields = [field(69,"Elan növü",["3722","3724"]), field(156,"Maliyyələşmə",[],"attr_property_financing"),
    field(344,"Mövzu",[],"attr_topic__79"), field(350,"Əşya vəziyyəti",[],"attr_furnished")];
  const draft = initialEditorDraft([], undefined, "79");
  draft.fieldValues = { 69: "3722", 156: "loan", 350: "yes" };
  assert.deepEqual(listingEditorValues(draft, "offer", fields).fieldOptions.map(f => f.id), [69,156]);
  draft.fieldValues[69] = "3724";
  assert.deepEqual(relevantFields("79",fields,draft.fieldValues).map(f => f.id), [69,344,350]);
  assert.equal(draft.fieldValues[156],"loan");
  fields[1].required = true;
  assert.ok(relevantFields("79",fields,draft.fieldValues).includes(fields[1]));
});

test("only compatible optional document inputs are merged", () => {
  const status = field(341,"Çıxarış",["yes","no"]);
  const document = field(342,"Sənəd növü",["deed","contract"]);
  assert.deepEqual(documentPair([status,document], "79"), { status,document });
  assert.equal(documentPair([status], "79"), undefined);
  status.required = true;
  assert.equal(documentPair([status,document], "79"), undefined);
});

test("model hints are scoped to brand and category, title suggestions leave input unchanged", () => {
  assert.ok(modelSuggestions("65","Apple iPhone").includes("iPhone 13"));
  assert.ok(modelSuggestions("57","Toyota").includes("Prius"));
  assert.deepEqual(modelSuggestions("57","Apple iPhone"), []);
  const draft = initialEditorDraft([], undefined, "65");
  draft.fieldValues = { 41:"Apple iPhone",13:"iPhone 13",43:"128 GB" };
  const editor = listingEditorValues(draft,"offer",[field(41,"Marka"),field(13,"Model"),field(43,"Yaddaş")]);
  assert.equal(suggestedTitle(editor,"Bakı"), "iPhone 13, 128 GB");
  assert.equal(draft.data.title, "");
});

test("optional details stay available and are submitted even with no primary controls", () => {
  const options = [field(385, "Kursun istiqaməti", ["en"]), field(386, "Dərsin formatı", ["group"])];
  const draft = initialEditorDraft([], undefined, "94");
  draft.fieldValues = { 385: "en", 386: "group" };
  const editor = listingEditorValues(draft, "offer", options);
  assert.deepEqual(groupPostingFields(editor.editorFieldOptions, "94"), { main: [], extra: options });
  const payload = listingPayload(editor, {
    traceId: "test", images: [], normalizedPrice: "50",
    videoValue: { video: null, busy: false, removed: false },
  });
  assert.deepEqual(payload.fields, [{ field_id: 385, value: "en" }, { field_id: 386, value: "group" }]);
});

test("optional groups never hide a newly mandatory field", () => {
  for (const category of ["48", "116", "83", "90", "94", "110"]) {
    const optional = field(1, "Xidmətin növü");
    const required = { ...field(2, "Kod"), required: true };
    assert.deepEqual(groupPostingFields([optional, required], category), { main: [required], extra: [optional] });
  }
  const camera = field(86, "Məhsul kateqoriyası");
  const kind = field(87, "Məhsul növü");
  assert.deepEqual(groupPostingFields([camera, kind], "86"), { main: [camera], extra: [kind] });
});

test("each staged product choice reveals its fields without hiding other required controls", () => {
  const expected: Record<string, number[][]> = {
    65: [[41], [13], [42, 43]],
    76: [[63], [35], [13, 64, 65]],
    66: [[45], [46, 47, 35]],
    111: [[94], [95], [96, 65]],
    119: [[108], [46, 107]],
  };
  for (const [category, stages] of Object.entries(expected)) {
    const options = [...stages.flat(), 900].map(id => ({ ...field(id, "Sahə"), required: true }));
    const answered = new Set<number>();
    for (const step of stages) {
      const visible = visiblePostingFields(category, options, f => answered.has(f.id) ? "x" : "");
      step.forEach(id => answered.add(id));
      assert.deepEqual(visible.map(f => f.id), [...answered, 900], category);
    }
  }
});

test("an incomplete draft and missing or optional prerequisites cannot strand a value", () => {
  const brand = { ...field(41, "Marka"), required: true };
  const model = { ...field(13, "Model"), required: true };
  assert.deepEqual(visiblePostingFields("65", [model], () => ""), [model]);
  assert.deepEqual(visiblePostingFields("65", [brand, model], f => f === model ? "A35" : ""), [brand, model]);
  brand.required = false;
  assert.deepEqual(visiblePostingFields("65", [brand, model], () => ""), [brand, model]);
});
