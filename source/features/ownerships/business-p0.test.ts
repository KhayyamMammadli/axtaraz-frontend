import assert from "node:assert/strict";
import { test } from "node:test";
import { businessChatContacts } from "./business-contact";
import { overlappingDays } from "./business-schedule";
import { businessDirectory } from "./filter-config";
import { productDraftKey, readDraft, saveDraft } from "../messages/thread-drafts";
import type { Ownership } from "./api";

test("F208 repeated facet values retain the filter even if no business qualifies", () => {
  const row: Ownership = { id: 1, title: "A", status: "active", recommended: false, level: "start" };
  const { selected, results } = businessDirectory([row], { credit: ["Kredit var", "Kredit var"] });
  assert.deepEqual(selected.credit, ["Kredit var"]);
  assert.equal(results.length, 0);
});

test("F225 local profiles and invalid product IDs never open a business chat", () => {
  const item = { id: 23, ownerId: 7, slug: "test" };
  assert.deepEqual(businessChatContacts(-1, [{ ...item, ownerId: -1 }]), []);
  assert.deepEqual(businessChatContacts(7, [item, { ...item, ownerId: 8 }, { ...item, id: -1 }, { ...item, slug: " " }]), [item]);
});

test("F225 a new business owner cannot inherit the previous recipient's unsent draft", () => {
  const key = productDraftKey(1, 23, 7);
  saveDraft(key, "Sual");
  assert.equal(readDraft(productDraftKey(1, 23, 8)), "");
  assert.equal(readDraft(productDraftKey(1, 23)), "");
  assert.equal(readDraft(key), "Sual");
  saveDraft(key, "");
});

test("F236 detects overlaps across midnight and the week boundary but allows adjacent shifts", () => {
  const schedule = { days: { 1: ["01:00–07:00", "07:00–12:00"], 6: ["08:00–10:00", "09:00–11:00"], 7: ["22:00–02:00", "23:00–23:30"] } };
  assert.deepEqual(overlappingDays([1, 6, 7], schedule), new Set([1, 6, 7]));
  assert.deepEqual(overlappingDays([1], schedule), new Set());
  assert.deepEqual(overlappingDays([6], schedule), new Set([6]));
});
