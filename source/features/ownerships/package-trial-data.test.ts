import { blankTrialFields, extraFields } from "./package-trial-form";
import assert from "node:assert/strict";
import { test } from "node:test";
import { packageQuotes, periods } from "./package-match";
import { emptyTrial, restoreTrial, sameTrial, trialDraft } from "./package-trial-data";
import { readOffer } from "./package-draft";

const identity = { name: "Lalə studiyası", slogan: "Təbiətdən ilham", about: "Gül kompozisiyaları" };

test("personal preview restores packages and service choices without trusting stored prices", () => {
  for (const days of periods) for (const plan of packageQuotes(days)) {
    const saved = trialDraft(identity, plan)!;
    const result = restoreTrial({ ...saved, choice: { ...saved.choice, price: 1 } });
    assert.deepEqual(result, saved);
    assert.equal(readOffer(result!.choice!)?.plan.price, plan.price);
    assert.ok(sameTrial(result, saved));
  }
});

test("stale offers do not erase the business, and invalid fields are never rendered", () => {
  assert.deepEqual(restoreTrial({ trial: identity, choice: { offer: [] } })?.trial.name, identity.name);
  assert.equal(restoreTrial({ trial: { ...identity, name: 7 } }), null);
  assert.equal(restoreTrial({ trial: emptyTrial }), null);
  assert.equal(trialDraft(emptyTrial, packageQuotes(30)[0]), null);
});

test("a file-only trial is recoverable, invalid images and unrelated fields are discarded", () => {
  const logo = new File([new Uint8Array(4096)], "test.png", { type: "image/png" });
  const restored = restoreTrial({ trial: { ...emptyTrial, logo, cover: "blob:expired", phone: "test" } });
  assert.deepEqual(restored?.trial, { ...emptyTrial, logo, cover: undefined });
  assert.ok(!sameTrial(restored, null));
});

test("editor-only changes and gallery files survive without a business name", () => {
  const fields = blankTrialFields();
  assert.equal(extraFields(fields), undefined);
  fields.data.city = "2";
  fields.selectedDays = [1, 2];
  fields.schedule.days = { 1: ["10:00-17:00"] };
  fields.blocks.team.push({ title: "Ayla", detail: "", note: "" });
  const photo = new File([new Uint8Array(4096)], "example.png", { type: "image/png" });
  const plan = packageQuotes(60)[1];
  const saved = trialDraft({ ...emptyTrial, fields, gallery: [photo] }, plan);
  const restored = restoreTrial(saved);
  assert.deepEqual(restored, saved);
  assert.ok(sameTrial(restored, saved));
  assert.equal(restoreTrial({ trial: { ...emptyTrial, fields: { data: { phone: [] } } } }), null);
  assert.equal(restoreTrial({ trial: { ...emptyTrial, gallery: [photo] } })?.trial.gallery?.[0], photo);
});
