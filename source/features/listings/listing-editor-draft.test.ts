import { editorProblem } from "./listing-editor-fields";
import { MAX_LISTING_PHOTOS } from "./listing-media";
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
  busy: false, removed: false };
const upload = { traceId: "trace", normalizedPrice: "40", images: ["cover", "second"], videoValue };
const preview = { photos: upload.images.map(url => ({ url })), cityLabel: "Bakı", stations: [{ id: 4, title: "Nizami" }],
  categoryLabel: "", contactPhone: "", accountName: "", videoValue };

test("preview formats the price and separates the category path from the displayed category", () => {
  const draft = initialEditorDraft([], undefined, "65");
  const show = (price: string, categoryLabel: string) => {
    draft.data.price = price;
    return listingPreview(listingEditorValues(draft, "offer", []), { ...preview, categoryLabel });
  };
  const listing = show("1250", "Elektroika / Telefonlar");
  assert.equal(listing.price, "1.250 ₼");
  assert.equal(listing.category, "Telefonlar");
  assert.deepEqual(listing.previewCategoryPath, ["Elektronika", "Telefonlar"]);
  assert.equal(draft.data.price, "1250");
  assert.equal(show("1250,50", "Telefonlar").price, "1.250,5 ₼");
  assert.equal(show("1250.50", "Telefonlar").price, "1.250,5 ₼");
  assert.equal(show("", "").price, "—");
  assert.equal(show("0", "TV/Audio").category, "TV/Audio");
  assert.equal(show("1", "A / B / C").category, "C");
});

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
  assert.equal(payload.video_autoplay, false);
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
  const moved = listingPayload(values, { ...edit, videoValue: { ...videoValue, position: 0 } });
  assert.equal(moved.video_position, 0);
  assert.equal(moved.video_id, "v1");
  assert.equal(moved.video_autoplay, true);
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

test("negative condition, delivery and remote choices survive preview, payload and untouched edits", () => {
  for (const [id, category, no] of [[8, "57", "İşlənmiş"], [9, "111", "Yoxdur"], [144, "165", "Xeyr"]] as const) {
    const options = [field(id, "", { type: "checkbox" })];
    const draft = initialEditorDraft(options, undefined, category);
    for (const [raw, answer] of [["", ""], ["1", "1"], ["0", "0"], [no, "0"]]) {
      draft.fieldValues = { [id]: raw };
      const editor = listingEditorValues(draft, "offer", options);
      assert.deepEqual(listingPayload(editor, upload).fields, answer ? [{ field_id: id, value: answer }] : []);
      if (answer === "0") assert.equal(listingPreview(editor, preview).specs?.[0].value, no);
    }
  }
});

test("area decimals normalize, out-of-range numbers are rejected, size labels remain valid", () => {
  const fields = [field(78, "", { type: "field", min: 0, max: 100000 })];
  const draft = initialEditorDraft(fields, undefined, "81");
  draft.fieldValues = { 78: "4,5" };
  assert.equal(listingPayload(listingEditorValues(draft, "offer", fields), upload).fields[0].value, "4.5");
  for (const area of ["0", "1,", "500000", "abc"]) assert.ok(editorProblem("81", fields, { 78: area }));
  const rooms = [field(73, "", { type: "field", min: 1, max: 20 })];
  for (const count of ["1.5", "21", "0"]) assert.ok(editorProblem("79", rooms, { 73: count }));
  assert.equal(editorProblem("111", [field(65, "", { type: "field" })], { 65: "XL" }), undefined);
});

test("promotion choice survives recovery without changing the submitted ad or granting paid status", () => {
  const draft = initialEditorDraft([], undefined, "31");
  const ordinary = listingEditorValues(draft, "offer", []);
  for (const promotion of ["bump", "urgent", "vip", "premium"] as const) {
    const restored = editorDraft({ ...draft, promotion, promotionDays: 15 });
    assert.equal(restored.promotionDays, 15);
    assert.equal(restored.promotion, promotion);
    const chosen = listingEditorValues(restored, "offer", []);
    assert.deepEqual(listingPayload(chosen, upload), listingPayload(ordinary, upload));
    assert.deepEqual(listingPreview(chosen, preview), listingPreview(ordinary, preview));
  }
  assert.equal(editorDraft(JSON.parse(JSON.stringify({ ...draft, promotion: "bogus" }))).promotion, undefined);
});

test("delivery details stay out of the form, preview and submission until enabled", () => {
  const draft = initialEditorDraft([], undefined, "65");
  const toggle = field(9, "delivery", { type: "checkbox" });
  const method = field(155, "attr_delivery_method");
  const fee = field(154, "attr_delivery_fee");
  const options = [toggle, fee, method];
  const editor = () => listingEditorValues(draft, "offer", options);
  assert.deepEqual(editor().editorFieldOptions, [toggle]);
  draft.fieldValues = { 9: "1", 154: "free", 155: "regions" };
  const enabled = listingPayload(editor(), upload).fields;
  assert.equal(enabled.length, 3);
  for (const no of ["0", "Yoxdur", "false"]) {
    draft.fieldValues[9] = no;
    assert.deepEqual(editor().editorFieldOptions, [toggle]);
    assert.deepEqual(listingPayload(editor(), upload).fields, [{ field_id: 9, value: "0" }]);
    assert.ok(!listingPreview(editor(), preview).specs?.some(spec => spec.value === "regions" || spec.value === "free"));
  }
  draft.fieldValues[9] = "Var";
  assert.deepEqual(listingPayload(editor(), upload).fields, enabled);
  delete draft.fieldValues[9];
  assert.deepEqual(editor().editorFieldOptions, options);
  draft.fieldValues = {};
  assert.deepEqual(listingEditorValues(draft, "offer", [method, fee]).editorFieldOptions, [method, fee]);
  fee.required = true;
  assert.ok(editor().editorFieldOptions.includes(fee));
});

test("pickup is an independent confirmation when shipping is unavailable", () => {
  const draft = initialEditorDraft([], undefined, "65");
  const choices = (entries: string[][]) => entries.map(([index,value]) => ({index,value,disabled:false}));
  const fields = [field(9, "delivery", { type: "checkbox" }),
    field(155, "attr_delivery_method", { type:"select", options: choices([["pickup","Ünvandan götürmə"],["regions","Bölgələrə çatdırılma"]]) }),
    field(154, "attr_delivery_fee", { type:"select", options: choices([["free","Pulsuz"],["paid","Ödənişli"]]) })];
  const editor = () => listingEditorValues(draft,"offer",fields);
  const answers = () => listingPayload(editor(),upload).fields.map(f=>f.value);
  draft.fieldValues = {9:"0",155:"regions",154:"free"};
  assert.deepEqual(answers(),["0"]);
  draft.fieldValues[155] = "pickup";
  assert.deepEqual(answers(),["0","pickup"]);
  draft.fieldValues[9] = "1";
  assert.deepEqual(answers(),["1","free"]);
  draft.fieldValues[155] = "regions";
  assert.deepEqual(answers(),["1","regions","free"]);
  assert.equal(listingPreview(editor(),preview).specs?.at(-1)?.value,"Ödənişsiz");
});

test("guest video can be previewed locally and only the completed upload ID is posted", () => {
  const editor = listingEditorValues(initialEditorDraft([], undefined, "65"), "offer", []);
  const pending = { file: new File(["clip"], "local.mp4"), url: "blob:local-clip", duration: 10 };
  const local = { ...videoValue, video: null, pending, position: 2 };
  const listing = listingPreview(editor, { ...preview, videoValue: local });
  assert.equal(listing.video?.position, 2);
  assert.deepEqual(listing.images, upload.images);
  assert.equal(listing.video?.url, pending.url);
  assert.equal(listing.video?.previewUrl, pending.url);
  const posted = listingPayload(editor, upload);
  assert.equal(posted.video_id, videoValue.video.id);
  assert.equal(posted.video_autoplay, false);
  assert.doesNotMatch(JSON.stringify(posted), /blob:|local\.mp4/);
});

test("video first requests a silent card clip and retains the selected photo fallback", () => {
  const editor = listingEditorValues(initialEditorDraft([], undefined, "65"), "offer", []);
  const selected = { ...videoValue, position: 0, video: { ...videoValue.video, preview_url: "short.mp4" } };
  const listing = listingPreview(editor, { ...preview, videoValue: selected });
  assert.equal(listing.video?.position, 0);
  assert.equal(listing.video?.autoplay, true);
  assert.equal(listing.image, "cover");
  const payload = listingPayload(editor, { ...upload, videoValue: selected });
  assert.equal(payload.video_autoplay, true);
  assert.deepEqual(payload.images, ["cover", "second"]);
  assert.equal(listingPayload(editor, { ...upload, videoValue: { ...selected, position: 2 } }).video_autoplay, false);
});

test("video poster stays off the photo list, even at time zero and at the photo limit", () => {
  const editor = listingEditorValues(initialEditorDraft([], undefined, "65"), "offer", []);
  const images = Array.from({ length: MAX_LISTING_PHOTOS }, (_, i) => `photo-${i}.jpg`);
  const photos = images.map(url => ({ url }));
  for (const position of [0, 1, 2]) {
    const frame = { url: "blob:frame", time: 0 };
    const selected = { ...videoValue, position, frame, video: { ...videoValue.video, poster_url: "old.jpg" } };
    const listing = listingPreview(editor, { ...preview, photos, videoValue: selected });
    assert.equal(listing.image, images[0]);
    assert.deepEqual(listing.images, images);
    assert.equal(listing.video?.posterUrl, frame.url);
    assert.equal(listing.video?.posterTime, 0);
    assert.equal(listing.video?.position, position);
    const posted = listingPayload(editor, { ...upload, images, videoValue: selected });
    assert.deepEqual(posted.images, images);
    assert.equal(posted.video_autoplay, position === 0);
    assert.doesNotMatch(JSON.stringify(posted), /blob:frame|posterTime/);
    const cleared = listingPreview(editor, { ...preview, photos, videoValue: { ...selected, frame: undefined } });
    assert.equal(cleared.video?.posterUrl, "old.jpg");
    assert.deepEqual(cleared.images, images);
  }
});

test("3000 seller characters survive preview, recovery and editing with additional fields", () => {
  const draft = initialEditorDraft([], undefined, "30");
  draft.data.description = "Şəkil ".repeat(499) + "ekran.";
  assert.equal(draft.data.description.length, 3000);
  draft.attributeLines = ["Rəng: Qara", "Material: Dəri"];
  draft.deliveryNote = "\nÇatdırılma: Şəhərdaxili · Ödənişsiz";
  draft.postingTopic = "phone-cases";
  const values = listingEditorValues(editorDraft(draft), "offer", []);
  const description = listingPayload(values, upload).description;
  assert.equal(description, draft.data.description + "\n\nXüsusiyyətlər:\nRəng: Qara\nMaterial: Dəri" + draft.deliveryNote + "\nMövzu: Telefon aksesuarları");
  assert.equal(listingPreview(values, preview).description, description);
  const restored = initialEditorDraft([], {
    id: 1, categoryId: 30, cityId: 1, title: "Telefon qabı", price: 40, description,
    address: "", coordinates: null, photos: [], fields: [], adType: "offer", lostAt: "",
    estimatedAt: "", rewardEnabled: false, rewardAmount: "", video: null, level: "",
  });
  assert.equal(restored.data.description, draft.data.description);
  assert.deepEqual(restored.attributeLines, draft.attributeLines);
  assert.equal(listingPayload(listingEditorValues(restored, "offer", []), upload).description, description);
});

test("listing descriptions preserve 3000 characters in all original leaves, including mobile numbers", () => {
  for (let id = 28; id <= 166; id++) {
    const draft = initialEditorDraft([], undefined, String(id));
    draft.data.description = "Ə".repeat(3000);
    const values = listingEditorValues(draft, "offer", []);
    assert.equal(listingPayload(values, upload).description, draft.data.description);
    assert.equal(listingPreview(values, preview).description, draft.data.description);
  }
});

test("the saved video slot stays in range when photos disappear after a draft is recovered", () => {
  const editor = listingEditorValues(initialEditorDraft([], undefined, "65"), "offer", []);
  const selected = { ...videoValue, position: 40 };
  const posted = listingPayload(editor, { ...upload, videoValue: selected });
  const shown = listingPreview(editor, { ...preview, videoValue: selected });
  assert.equal(posted.video_position, 2);
  assert.equal(shown.video?.position, posted.video_position);
  assert.equal(posted.video_autoplay, false);
});
