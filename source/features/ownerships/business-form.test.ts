import assert from "node:assert/strict";
import { test } from "node:test";
import { extraIssue, formRevision, initialForm, localChanges, newRevision, scheduleFor } from "./business-form";
import { revisionChanges, revisionIssue, updateBody } from "./profile-revision";

const edit = newRevision({
  id: 42, title: "Sınaq", status: "active", recommended: false, level: "business",
  mobile_number: "+994 50 111 22 33", description: "Mətn", slogan: "a".repeat(95),
  work_days: ["1", "3"], active_menu_links: ["products", "custom"],
  images_full: ["a.jpg", "b.jpg"], latitude: 40, longitude: 49,
}, "sample", { order: [], hidden: [] });

test("editing an existing long slogan indirectly does not truncate it or block approval", () => {
  const { data } = initialForm(edit);
  const updated = formRevision(edit.base, { ...data, name: "Yeni ad", email: "test@example.org" }, [1, 3], edit.base.menu);
  assert.deepEqual(revisionChanges(edit.base, updated).map(item => item.field), ["title"]);
  assert.equal(revisionIssue(updated, edit.base, false), undefined);
  assert.equal(revisionIssue({ ...updated, slogan: "b".repeat(81) }, edit.base, false)?.[0], "slogan");
  assert.equal("email" in updateBody(updated), false);
  assert.deepEqual(updateBody(updated).active_menu_links, ["products", "custom"]);
});

test("draft preserves media order, cleared map and extras without overwriting approved name", () => {
  const original = initialForm(edit);
  const form = initialForm(edit);
  form.data.name = "Draft";
  form.data.delivery = true;
  form.pictures.gallery.reverse();
  form.coordinates = null;
  const { draft } = localChanges(form, original);
  assert.deepEqual(draft.data, { delivery: true });
  const restored = initialForm({ ...edit, draft });
  assert.equal(restored.coordinates, null);
  assert.equal(restored.data.name, edit.base.title);
  assert.equal(restored.pictures.gallery[0].url, "b.jpg");
  assert.deepEqual(localChanges(restored, restored).labels, []);
});

test("create keeps extra social accounts local and preserves the existing Instagram contract", () => {
  const form = initialForm();
  Object.assign(form.data, { instagram: "test", tiktok: "sample", category: "42", email: "test@example.org" });
  assert.deepEqual(localChanges(form, initialForm(), true).draft.data, { tiktok: "sample", email: "test@example.org" });
});

test("both forms reject invalid websites, duplicate phone numbers and overlapping hours", () => {
  const { data, blocks } = initialForm(edit);
  assert.ok(extraIssue({ ...data, website: "javascript:void(0)" }, blocks, [], {}, true));
  const schedule = { days: { 1: ["09:00-13:00", "12:00-16:00"], 2: ["09:00-12:00"] } };
  assert.ok(extraIssue(data, blocks, [1], schedule, false));
  assert.deepEqual(scheduleFor([2], schedule).days, { 2: ["09:00-12:00"] });
  assert.equal(extraIssue(data, blocks, [2], schedule, false), undefined);
  blocks.phones.push({ title: "Satış", detail: "0501112233", note: "" });
  assert.ok(extraIssue(data, blocks, [2], schedule, false));
});
