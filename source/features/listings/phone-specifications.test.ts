import { test } from "node:test";
import assert from "node:assert/strict";
import { initialEditorDraft, listingEditorValues, listingPayload } from "./listing-editor-draft";
import { phoneDefaults, phoneModels } from "./phone-specifications";
import { modelSuggestions } from "./posting-models";
import type { ListingFieldOption } from "./edit-api";

const brands = ["Apple iPhone", "Samsung", "Xiaomi", "Honor", "Huawei"];
function field(id: number, title: string, choices: string[] = []): ListingFieldOption {
  return { id, title, type: choices.length ? "select" : "field", required: false, max: null, min: null, placeholder: null,
    options: choices.map((value, i) => ({ index: String(i + 1), value, disabled: false })) };
}
const fields = [
  field(41, "Marka", brands), field(13, "Model"), field(267, "Ekran diaqonalı, düym"),
  field(268, "Kamera, MP"), field(270, "Ekran texnologiyası", ["AMOLED", "OLED", "LCD"]),
  field(271, "Qətnamə", ["HD", "Full HD", "QHD / 2K"]), field(272, "Yenilənmə tezliyi, Hz"),
  field(160, "Əməliyyat sistemi", ["Android", "iOS"]), field(161, "Mobil şəbəkə", ["5G", "4G / LTE"]),
  field(269, "Port", ["USB-C", "Micro-USB", "Lightning"]), field(42, "Rəng"), field(43, "Yaddaş"),
];
const phone = { 41: "1", 13: "iPhone 13 Pro Max" };

test("all phones with factory data resolve by brand and exact model only", () => {
  for (const brand of brands) {
    const models = phoneModels(brand);
    const options = modelSuggestions("65", brand);
    assert.ok(models.length);
    for (const model of models) {
      assert.ok(options.includes(model));
      assert.ok(phoneDefaults("65", fields, { 41: brand, 13: model })?.defaults[267], model);
    }
  }
  assert.equal(phoneDefaults("76", fields, phone), undefined);
  assert.equal(phoneDefaults("65", fields, { ...phone, 41: "Samsung" }), undefined);
  assert.equal(phoneDefaults("65", fields, { ...phone, 13: "iPhone 13 Pro Max copy" }), undefined);
});

test("seller corrections and clears win, switching model recalculates defaults without changing the draft", () => {
  const raw = { ...phone, 270: "", 268: "16" };
  const first = phoneDefaults("65", fields, raw)!;
  assert.equal(first.defaults[267], "6.7");
  assert.equal(first.defaults[272], "120");
  assert.equal(first.pixels, "2778 × 1284");
  for (const id of [42, 43, 268, 270, 271]) assert.equal(first.defaults[id], undefined);
  const next = phoneDefaults("65", fields, { ...raw, 13: "iPhone 13" })!;
  assert.equal(next.defaults[267], "6.1");
  assert.equal(next.defaults[272], "60");
  assert.equal(next.pixels, "2532 × 1170");
  assert.deepEqual(raw, { ...phone, 270: "", 268: "16" });
});

test("missing, disabled and repurposed options are never submitted as phone specifications", () => {
  const partial = fields.filter(f => f.id !== 160).map(f => {
    if (f.id === 267) return { ...f, title: "Başqa sahə" };
    if (f.id === 270) return { ...f, options: f.options.map(o => ({ ...o, disabled: true })) };
    return f;
  });
  const { defaults } = phoneDefaults("65", partial, phone)!;
  for (const id of [160, 267, 270]) assert.equal(defaults[id], undefined);
});

test("phone preview values and submission use the form's option IDs and leave unmatched resolution out", () => {
  const { defaults, count } = phoneDefaults("65", fields, phone)!;
  assert.equal(count, 7);
  const draft = initialEditorDraft(fields, undefined, "65");
  const editor = listingEditorValues({ ...draft, fieldValues: { ...phone, ...defaults } }, "offer", fields);
  const payload = listingPayload(editor, { traceId: "test", images: [], normalizedPrice: "100",
    videoValue: { video: null, busy: false, removed: false } });
  const values = Object.fromEntries(payload.fields.map(f => [f.field_id, f.value]));
  assert.equal(values[267], "6.7");
  assert.equal(values[270], "2");
  assert.equal(values[269], "3");
  assert.equal(values[271], undefined);
});
