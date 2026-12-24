import { test } from "node:test";
import assert from "node:assert/strict";
import { initialForm, localChanges, newRevision, pendingSocials, scheduleFor } from "./business-form";
import { businessWhatsApp, telegramHandle } from "./business-contact";
import { listingAllowance, readAllowance } from "./listing-allowance";
import { businessViews, sumListingViews } from "./profile-metrics-counts";
import { checkedCredit } from "../payments/ad-credit";

const edit = newRevision({
  id: 8, title: "Profil", status: "active", recommended: false, level: "business",
  main_image: "1.jpg", cover_image: "cover.jpg", address: "Bakı", latitude: 40, longitude: 49,
  socials: { facebook: "verified" },
}, "key", { order: [], hidden: [] });

test("P0 3–4 media edits do not pin unrelated old images or expired object URLs", () => {
  const original = initialForm(edit);
  const form = initialForm(edit);
  form.pictures.logo = [{ id: "local", name: "logo.png", file: new File(["logo"], "logo.png"), url: "blob:preview" }];
  const { draft } = localChanges(form, original);
  assert.deepEqual(Object.keys(draft.pictures!), ["logo"]);
  assert.equal(draft.pictures!.logo![0].url, "");
  assert.equal(form.pictures.logo[0].url, "blob:preview");
  const newer = initialForm({ ...edit, draft, source: { ...edit.source, cover_image: "new.jpg" } });
  assert.equal(newer.pictures.cover[0].url, "new.jpg");
  newer.pictures.cover = [];
  assert.deepEqual(initialForm({ ...edit, draft: localChanges(newer, original).draft }).pictures.cover, []);
});

test("P0 9 a missing or expired allowance is not a confirmed zero", () => {
  const row = { id: 6, package: { status: "active" }, listings: { remaining: 0 } };
  assert.equal(listingAllowance(row), 0);
  assert.equal(listingAllowance({ ...row, listings: null }), undefined);
  assert.equal(listingAllowance({ ...row, listings: { limit: 3, remaining: 4 } }), undefined);
  assert.equal(listingAllowance({ ...row, package: { ...row.package, ends_at: "2023-01-01T00:00:00Z" } }), undefined);
});
test("P0 9 re-read the selected account and reject another business's balance", async t => {
  let id = 7, remaining = 1;
  t.mock.method(globalThis,"fetch",async () => Response.json({ success: true, data: { id, package:{status:"active"}, listings:{remaining} } }));
  const read = () => readAllowance(6,new AbortController().signal);
  assert.equal(await read(),undefined);
  id = 6;
  assert.equal(await read(),1);
  remaining = 0;
  assert.equal(await read(),0);
});
test("P0 10–11 a cleared marker stays cleared, and only selected shifts survive", () => {
  const form = initialForm(edit);
  form.data.address = "Naxçıvan";
  form.coordinates = null;
  form.schedule = scheduleFor([1], { days: { 1: ["09:00–18:00"], 2: ["10:00–18:00"] } });
  const restored = initialForm({ ...edit, draft: localChanges(form, initialForm(edit)).draft });
  assert.equal(restored.coordinates, null);
  assert.deepEqual(restored.schedule.days, {1:["09:00–18:00"]});
});
test("P0 12 account links require explicit restoration, no silent overwrite", () => {
  const record = { ...edit, example: false, draft: {data:{facebook:"old",youtube:"@channel",linkedin:"company"}} };
  const { data } = initialForm(record);
  assert.equal(data.facebook, "verified");
  assert.equal(data.youtube, "");
  assert.equal(data.linkedin, "company");
  assert.deepEqual(pendingSocials(record), [{key:"youtube",value:"@channel"}]);
  assert.deepEqual(pendingSocials({...record, social:false}), []);
  assert.equal(telegramHandle("https://t.me/share"), undefined);
  assert.equal(telegramHandle("@example_user"),"example_user");
});
test("P0 14 only a valid business destination becomes a WhatsApp link", () => {
  assert.equal(businessWhatsApp("+994 50 000 00 00")?.href,"https://wa.me/994500000000");
  assert.equal(businessWhatsApp("0500000000?text=hi"),undefined);
});
test("P0 17 numeric strings count without treating missing views as zero", () => {
  assert.equal(businessViews("12","30",0).totalViews,42);
  assert.equal(businessViews("","30",0).totalViews,null);
  assert.equal(businessViews("1e2",20,0).views,null);
  assert.equal(sumListingViews(1,[{id:5,ownership_id:1,view_count:4},{id:5,ownership_id:1,view_count:7}],1),7);
});
test("P0 18 validate full, partial and depleted advertising credit in qəpik", () => {
  const ad = { tariff:1000, discount:170, before:30, debit:30, remaining:0 };
  assert.deepEqual(checkedCredit(ad,800,"8.00"),ad);
  assert.equal(checkedCredit({...ad,before:1000,debit:830,remaining:170},0,"0")?.remaining,170);
  assert.equal(checkedCredit({...ad,before:0,debit:0},830,"8.30")?.debit,0);
  assert.equal(checkedCredit(undefined,1000,"10"),undefined);
  assert.throws(()=>checkedCredit(ad,800,"7.99"));
  assert.throws(()=>checkedCredit({...ad,remaining:10},800,"8.00"));
  assert.throws(()=>checkedCredit({...ad,debit:-1},800,"8.00"));
});
