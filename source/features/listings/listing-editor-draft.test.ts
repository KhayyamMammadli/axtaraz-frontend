import assert from "node:assert/strict";
import { test } from "node:test";
import type { ListingFieldOption } from "./edit-api";
import { editorDraft, initialEditorDraft, listingEditorValues, listingPayload, listingPreview } from "./listing-editor-draft";
import { MOBILE_NUMBER_FIELD, MOBILE_NUMBERS_CATEGORY, MOBILE_OPERATOR_FIELD } from "./mobile-numbers";

function field(id: number, code: string, overrides: Partial<ListingFieldOption> = {}): ListingFieldOption {
  return { id, code, type: "text", title: code, required: false, placeholder: null, min: null, max: null,
    options: [], ...overrides };
}

const videoValue = { video: { id: "v1", url: "clip.mp4", status: "ready" as const },
  autoplay: true, busy: false, removed: false };
const upload = { traceId: "trace", normalizedPrice: "40", images: ["cover", "second"], videoValue };
const preview = { photos: upload.images.map(url => ({ url })), cityLabel: "Bakı", stations: [{ id: 4, title: "Nizami" }],
  categoryLabel: "", contactPhone: "", accountName: "", videoValue };

test("recovery restores only user input without retaining a previous submission's metadata", () => {
  const draft = initialEditorDraft([], undefined, "31");
  draft.data.city = "1";
  draft.subway = "4";
  draft.fieldValues[1] = "yes";
  assert.deepEqual(editorDraft({ ...draft, offline: true, requestId: "old" }), draft);
});

test("preview and submission agree on metro, schedule, video and visible fields", () => {
  const draft = initialEditorDraft([], undefined, "31");
  draft.data.city = "1";
  draft.subway = "4";
  const schedule = { timezone: "Asia/Baku", days: { 1: ["09:00-18:00"] } };
  const fields = [field(1, "call_schedule"), field(2, "contact_number"), field(3, "delivery_fee"),
    field(4, "condition", { type: "checkbox" }), field(5, "empty")];
  draft.fieldValues = { 1: JSON.stringify(schedule), 2: "phone", 3: " 5,50 ", 4: "0", 99: "hidden" };
  const values = listingEditorValues(draft, "offer", fields);
  const listing = listingPreview(values, preview);
  const payload = listingPayload(values, upload);
  assert.deepEqual(listing.callSchedule, schedule);
  assert.deepEqual(listing.specs, [{ label: "delivery_fee", value: "5.50" }, { label: "condition", value: "Xeyr" }]);
  assert.equal(listing.subway, "Nizami");
  assert.equal(payload.subway_id, 4);
  assert.deepEqual(listing.video, { url: "clip.mp4", previewUrl: "clip.mp4", posterUrl: "cover", autoplay: false });
  assert.equal(payload.video_id, "v1");
  assert.equal(payload.video_autoplay, true);
  assert.deepEqual(payload.fields.map(({ field_id }) => field_id), [1, 2, 3, 4]);
  const moved = listingEditorValues({ ...draft, data: { ...draft.data, city: "2" } }, "offer", fields);
  assert.equal(listingPreview(moved, preview).subway, undefined);
  assert.equal(listingPayload(moved, upload).subway_id, null);
});

test("an existing video stays untouched unless removed or replaced", () => {
  const values = listingEditorValues(initialEditorDraft([]), "wanted", []);
  const edit = { ...upload, initialListing: { video: videoValue.video } };
  const unchanged = listingPayload(values, edit);
  assert.equal("video_id" in unchanged || "video_remove" in unchanged || "ad_type" in unchanged, false);
  const removed = listingPayload(values, { ...edit, videoValue: { ...videoValue, video: null, removed: true } });
  assert.equal(removed.video_remove, true);
  const processing = { ...videoValue, video: { id: "v2", status: "processing" as const }, busy: true };
  assert.equal(listingPreview(values, { ...preview, videoValue: processing }).video, undefined);
});

test("mobile number titles use the operator label while the payload sends its index", () => {
  const draft = initialEditorDraft([], undefined, MOBILE_NUMBERS_CATEGORY);
  draft.mobileNumberDraft = { prefix: "50", digits: "1234567" };
  draft.fieldValues[MOBILE_OPERATOR_FIELD] = "Azercell";
  const options = [{ index: "7", value: "Azercell", disabled: false }];
  const values = listingEditorValues(draft, "offer",
    [field(MOBILE_OPERATOR_FIELD, "operator", { options }), field(MOBILE_NUMBER_FIELD, "number")]);
  const payload = listingPayload(values, upload);
  assert.equal(payload.title_product, "+994 50 123 45 67 · Azercell");
  assert.equal(payload.description, "Mobil nömrə satılır.");
  assert.deepEqual(payload.fields.map(item => item.value), ["7", "+994 50 123 45 67"]);
  assert.equal(listingPreview(values, preview).title, payload.title_product);
});

test("a lost item's reward is separate from the price and is omitted when disabled", () => {
  const draft = initialEditorDraft([]);
  draft.data.reward = "25";
  const disabled = listingEditorValues(draft, "lost", []);
  assert.equal("reward_amount" in listingPayload(disabled, upload), false);
  const enabled = listingEditorValues({ ...draft, rewardEnabled: true }, "lost", []);
  assert.equal(listingPayload(enabled, { ...upload, reward: "25" }).reward_amount, 25);
  assert.equal(listingPreview(enabled, preview).price, "25 ₼ mükafat");
});
