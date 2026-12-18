import assert from "node:assert/strict";
import { test } from "node:test";
import type { Ownership } from "./api";
import { initialRevision, previewRevision, revisionChanges, revisionIssue, updateBody } from "./profile-revision";

const original: Ownership = {
  id: 10, title: "Akademiya", status: "active", recommended: false, level: "business",
  description: "Əvvəlki mətn", slogan: "Təlim", mobile_number: "+994 50 111 22 33",
  work_days: ["1", "3", "4"], active_menu_links: ["products", "about", "custom"],
  socials: { telegram: "@test_1", instagram: "academy" }, address: "Bakı", latitude: 40, longitude: 49,
};
const base = initialRevision(original);

test("profile preview does not alter approved fields, images or contacts", () => {
  const draft = { ...base, slogan: "Yeni sloqan", logo: "new-logo", address: "Şəki", instagram: "new" };
  const preview = previewRevision(original, draft);
  assert.equal(preview.slogan, draft.slogan);
  assert.equal(preview.latitude, undefined);
  assert.equal(preview.main_image_full, draft.logo);
  assert.equal(original.slogan, "Təlim");
  assert.equal(original.main_image_full, undefined);
  assert.equal(original.socials?.instagram, "academy");
  assert.deepEqual(revisionChanges(base, draft).map(change => change.field), ["slogan", "address", "logo", "instagram"]);
});

test("unchanged data, phone formatting and checkbox order are not changes", () => {
  assert.deepEqual(revisionChanges(base, { ...base, days:[4,1,3], menu:[...base.menu].reverse(),
    title: " Akademiya ", phone:"0501112233" }), []);
});

test("edited profile validation blocks invalid contact fields and empty work weeks", () => {
  assert.equal(revisionIssue(base, base, false), undefined);
  for (const [field, value] of Object.entries({ title:" ", slogan:"s".repeat(81), description:"", phone:"050abc", days:[],
    instagram:"https://example.com/other", telegram:"https://example.com/other" })) {
    assert.equal(revisionIssue({ ...base, [field]: value }, base, false)?.[0], field);
  }
  const demo = { ...base, hours:"09:00–18:00", email:"mail@example.org" };
  assert.equal(revisionIssue(demo, demo, true), undefined);
  assert.equal(revisionIssue({ ...demo, site:"javascript:alert(1)" }, demo, true)?.[0], "site");
});

test("existing API receives the complete editable snapshot with no demo or image fields", () => {
  const payload = updateBody({ ...base, description:"Yenilik", logo:"new", email:"test@example.org" });
  assert.deepEqual(payload, {
    title:"Akademiya", slogan:"Təlim", description:"Yenilik", mobile_number:"994501112233", work_days:[1,3,4],
    active_menu_links:["products","about","custom"], social_instagram:"academy", social_telegram:"@test_1",
    social_x:"", social_facebook:"", social_youtube:"",
  });
});
