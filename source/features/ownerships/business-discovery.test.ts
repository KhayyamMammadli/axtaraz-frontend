import { test } from "node:test";
import assert from "node:assert/strict";
import { discoveryFeatures, questionIssue, searchSnippet } from "./business-discovery";
import { initialForm, localChanges, newRevision } from "./business-form";
import { packageQuotes, periods } from "./package-match";
import { blankTrialFields, restoreFields } from "./package-trial-form";

const row = { title: "Ödəniş necə edilir?", detail: "Kartla.", note: "" };

test("questions start at Plus and search titles at Business in every fixed plan", () => {
  for (const days of periods) for (const plan of packageQuotes(days)) {
    const expected = { faq: plan.tier >= 1, search: plan.tier >= 3 };
    assert.deepEqual(discoveryFeatures(plan.name), expected);
    assert.deepEqual(discoveryFeatures("start", plan.ids), expected);
  }
  assert.deepEqual(discoveryFeatures("Biznes"), { faq: true, search: true });
  assert.deepEqual(discoveryFeatures(undefined), { faq: false, search: false });
});

test("question validation catches incomplete answers and Azerbaijani duplicate questions", () => {
  assert.equal(questionIssue([]), undefined);
  assert.equal(questionIssue([row]), undefined);
  assert.equal(questionIssue([{ ...row, title: "  " }])?.field, "question");
  assert.equal(questionIssue([{ ...row, detail: "  " }])?.field, "answer");
  assert.equal(questionIssue([row, { ...row, title: " ÖDƏNİŞ  NECƏ EDİLİR " }])?.index, 1);
});

test("a blank search preview uses the profile without overwriting the original text", () => {
  const fields = blankTrialFields();
  Object.assign(fields.data, { name: "Ad", slogan: "Şüar", about: "Mətn" });
  assert.deepEqual(searchSnippet(fields.data), { title: "Ad", description: "Şüar" });
  fields.data.searchTitle = "Başlıq";
  fields.data.searchDescription = " Təsvir ";
  fields.blocks.faq.push(row);
  const restored = restoreFields(JSON.parse(JSON.stringify(fields)))!;
  assert.deepEqual(searchSnippet(restored.data), { title: "Başlıq", description: "Təsvir" });
  assert.deepEqual(restored.blocks.faq, [row]);
  assert.equal(fields.data.name, "Ad"); // The main draft stores the name separately.
  assert.deepEqual(restoreFields({ blocks: { faq: [null, { title: 42 }] } }), undefined);
});

test("create and edit both keep questions and search text in local drafts, including legacy forms", () => {
  const edit = newRevision({ id: 3, level: "business", status: "active", recommended: false, title: "Ad" },
    "example", { order: [], hidden: [] });
  const original = initialForm(edit);
  const form = initialForm(edit);
  form.blocks.faq.push(row);
  form.data.searchTitle = "Başlıq";
  form.data.searchDescription = "Təsvir";
  for (const creating of [true, false]) {
    const { draft, labels } = localChanges(form, original, creating);
    assert.equal(labels.length, 3);
    assert.deepEqual(initialForm({ ...edit, draft }), form);
    const legacy = JSON.parse(JSON.stringify(draft));
    delete legacy.blocks.faq;
    assert.deepEqual(initialForm({ ...edit, draft: legacy }).blocks.faq, []);
  }
});
