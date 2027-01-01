import { test } from "node:test";
import assert from "node:assert/strict";
import { currentServices, serviceWindows } from "./listing-services";
import { activeSellerCount, ownerListing, publishedFacts, salaryAmount, salaryFields } from "./listing-facts";
import { editorDefaults, editorProblem, scheduleValue } from "./listing-editor-fields";
import { productFacts } from "./product-detail-facts";
import { missingCopies } from "./listing-submission";
import { publicContact } from "./listing-contact";
import { recoveryDestinations } from "./listing-recovery";
import { businessSchedule } from "@/features/ownerships/business-schedule";
import { verifiedVideo } from "@/features/uploads/upload-video";
import type { ListingFieldOption } from "./edit-api";

function field(id: number, code: string): ListingFieldOption {
  return { id, code, title: code, options: [], required: false, placeholder: null, type:"text", min:null, max:null };
}

test("F067 deleted ads broaden a safe last search without retaining filters or an external URL", () => {
  const query = "/full-search?category=79&title=Bakı&sort=old";
  assert.deepEqual(recoveryDestinations(query).map(item => item.href),
    [query, "/full-search?title=Bak%C4%B1", "/full-search?category=79", "/full-search"]);
  for (const path of [null, "//example.com", "/account/listings", "/full-search/../private"]) {
    assert.deepEqual(recoveryDestinations(path).map(item => item.href), ["/full-search"]);
  }
});

test("F121 editor only uses published IDs and preserves a negative deed separately from a missing one", () => {
  const options = ["floor", "building_floors", "document_type", "deed"].map((code,i) => field(i + 1,code));
  const values = editorDefaults("79", options, { floor:3, buildingFloors:12, documentType:"contract", deed:"no" });
  assert.deepEqual(values, {1:"3",2:"12",3:"Müqavilə",4:"Yoxdur"});
  assert.equal(editorProblem("79",options,values), undefined);
  assert.ok(editorProblem("79",options,{...values,1:"13"}));
  assert.ok(editorProblem("79",options,{...values,3:"Çıxarış"}));
  assert.deepEqual(editorDefaults("79", options, {}),{});
  assert.deepEqual(editorDefaults("65", options, {floor: 3}),{});
  assert.deepEqual(publishedFacts("79", {floor:3, building_floors:12, deed:false}, []).map(item => item.value), ["3","12","Yoxdur"]);
});

test("F140 service badges expire independently and an empty list overrides legacy level", () => {
  const services = serviceWindows([{level:"vip",ends_at:"2026-12-15T09:00Z"},{level:"premium"},{level:"urgent"},{level:"urgent"},{level:"new"}]);
  const instant = Date.parse("2026-12-15T09:00Z");
  assert.deepEqual(currentServices(services, undefined, instant-1),{levels:["vip","premium","urgent"],next:instant});
  assert.deepEqual(currentServices(services,"vip",instant).levels,["premium","urgent"]);
  assert.deepEqual(currentServices([],"vip",instant).levels,[]);
  assert.deepEqual(currentServices(undefined,"vip",instant).levels,["vip"]);
});

test("F156 F157 confirmed model, condition, delivery and warranty win over descriptive guesses", () => {
  const declared = publishedFacts("65", {model:"Galaxy S23",condition:"used",delivery_fee:0,warranty_months:12}, []);
  const facts = productFacts("65","Samsung Galaxy S22","Yeni. Zəmanət yoxdur. Çatdırılma yoxdur.",declared,"offer");
  for (const fact of declared) assert.equal(facts.filter(item => item.label === fact.label).length, 1);
  assert.deepEqual(declared.map(item => item.value),["Galaxy S23","İşlənmiş","12 ay","Ödənişsiz"]);
  assert.deepEqual(publishedFacts("65",{delivery_fee:null,warranty_months:""},[]),[]);
  assert.equal(publishedFacts("65",{delivery_fee:5},[])[0].value,"5 ₼");
});

test("F160 F337 night shifts cross midnight, exceptions and missing days are distinct", () => {
  const schedule = { timezone:"Asia/Baku", days:{1:["22:00–02:00"]} };
  const at = new Date("2026-12-14T21:05:00Z");
  assert.equal(businessSchedule({work_schedule:schedule},at)?.open,true);
  assert.equal(businessSchedule({work_schedule:schedule},new Date("2026-12-15T08:00:00Z"))?.open,null);
  assert.equal(businessSchedule({work_schedule:{...schedule,exceptions:{"2026-12-15":[]}}},at)?.open,false);
  assert.equal(editorProblem("79",[field(1,"call_schedule")], {1:JSON.stringify(schedule)}),undefined);
  assert.ok(editorProblem("79",[field(1,"call_schedule")], {1:'{"days":{"1":["12:00–"]}}'}));
  assert.equal(scheduleValue("abc"),undefined);
});

test("F164 seller totals are independent of pagination; invalid counts do not become totals", () => {
  assert.equal(activeSellerCount(23),23);
  for (const value of [null,undefined,-1,0,"23",3.5]) assert.equal(activeSellerCount(value),undefined);
});

test("F171 salary negotiation is never displayed as a zero price", () => {
  assert.equal(salaryAmount("165",{salary_negotiable:true},"0 ₼"),"Razılaşma yolu ilə");
  assert.equal(salaryAmount("165",{salary_period:"monthly"},"800 ₼"),"800 ₼ · Aylıq");
  assert.equal(salaryAmount("65",{salary_negotiable:true},"40 ₼"),"40 ₼");
  assert.deepEqual(editorDefaults("165",[field(4,"salary_period")],undefined,"daily"),{4:"Günlük"});
});

test("F178 retry only missing names and preserve original cover order", () => {
  const photos = ["cover.jpg","second.jpg","third.jpg"].map(existingName => ({ existingName }));
  const copied = new Set(["cover.jpg","third.jpg"]);
  assert.deepEqual(missingCopies(photos,copied), ["second.jpg"]);
  copied.add("second.jpg");
  assert.deepEqual(missingCopies(photos,copied), []);
  assert.deepEqual(photos.map(row => row.existingName), ["cover.jpg","second.jpg","third.jpg"]);
});

test("F187 each private moderation note stays attached to its own ad", () => {
  const records = ["Düzəliş", "Başlıq", ""].map(reason => ({inactive_notice:{status:"REEDIT",reason}})).map(ownerListing);
  assert.deepEqual(records.map(item => item.inactive?.reason),["Düzəliş","Başlıq",""]);
  assert.equal(ownerListing({inactive:undefined}).inactive,undefined);
});

test("F336 only a verified public override wins over a business's default contact", () => {
  const ad = { contact_number:"0502222222",contact_public:true,contact_verified:true };
  assert.equal(publicContact(ad,"0501111111"),"0502222222");
  assert.equal(publicContact({...ad,contact_public:false},"0501111111"),"0501111111");
  assert.equal(publicContact({...ad,contact_verified:false}),"");
  assert.equal(publicContact({contact_number:"0500000000"}),"0500000000");
});

test("F343 an unreadable duration requires a measured server value", () => {
  const video = {id:"a",status:"ready" as const};
  assert.throws(() => verifiedVideo(video, "a", null));
  assert.equal(verifiedVideo(video, "a", 59),video);
  assert.throws(() => verifiedVideo({...video,duration:120.1}, "a", 59));
  assert.equal(verifiedVideo({...video,duration:120},"a",null).duration,120);
});

test("F121 floor indices resolve independently of numeric labels and legacy deed aliases", () => {
  const floors = { ...field(1, "floor"), options: ["1", "2", "3"].map((value, index) =>
    ({ value, index: String(index), disabled: false })) };
  const options = [floors, field(2,"building_floors"), field(3,"deed"), field(4,"document_type")];
  assert.deepEqual(editorDefaults("79", options, { floor: 3 }), { 1: "2" });
  assert.ok(editorProblem("79", options, { 1:"2", 2:"2" }));
  assert.ok(editorProblem("79", options, { 3:"false", 4:"Kupça" }));
  assert.equal(editorProblem("79", options, { 3:"false", 4:"Müqavilə" }), undefined);
});

test("F336 incomplete or malformed flags cannot disclose the private override", () => {
  for (const flags of [{contact_public:true}, {contact_verified:true}, {contact_verified:1, contact_public:"false"}]) {
    const ad = {contact_number:"0501234567", ...flags};
    assert.equal(publicContact(ad), "");
    assert.equal(publicContact(ad,"0500000000"), "0500000000");
  }
});

test("F337 accepts a real exception date and rejects impossible dates, zones and times", () => {
  const check = (date:string, time:string, timezone="Asia/Baku") => scheduleValue(
    JSON.stringify({days:{}, timezone, exceptions:{[date]:[time]}}));
  assert.ok(check("2028-02-29", "22:00–02:00"));
  assert.equal(check("2027-02-29", "22:00–02:00"), undefined);
  assert.equal(check("2028-02-29", "25:00–02:00"), undefined);
  assert.equal(check("2028-02-29", "22:00–02:00", "bad/zone"), undefined);
});

test("F140 service windows reject invalid dates and keep the same boundaries across time zones", () => {
  const rows = serviceWindows([
    { level: "vip", starts_at: "2027-02-29T08:00Z" },
    { level: "premium", ends_at: "2028-02-29T12:00" },
    { level: "urgent", starts_at: "2028-02-29T12:00+04:00", ends_at: "2028-02-29T08:15Z" },
  ]);
  const start = Date.parse("2028-02-29T08:00Z");
  assert.deepEqual(currentServices(rows, "premium", start - 1), { levels: [], next: start });
  assert.deepEqual(currentServices(rows, "premium", start).levels, ["urgent"]);
  assert.deepEqual(currentServices(rows, "premium", start + 900000).levels, []);
});

test("F134 F171 salary labels agree between cards and details even when the period is at the top level", () => {
  const params = { salary_period: "daily", salary_negotiable: true };
  const item = { salary_period: "monthly", salary_negotiable: false, params };
  assert.equal(salaryAmount("165", salaryFields(item), "800 ₼"), "800 ₼ · Aylıq");
  assert.equal(salaryAmount("165", salaryFields({ params }), "0 ₼"), "Razılaşma yolu ilə");
});

test("F187 a malformed legacy notice cannot conceal the current moderation reason", () => {
  const item = ownerListing({ inactive: false, inactive_notice: { status: "REEDIT", reason: "Başlıq" } });
  assert.equal(item.inactive?.reason, "Başlıq");
});

test("F343 reject coerced durations even if the browser measured a valid length", () => {
  for (const raw of [true, [1], "0x2", "1e1"]) {
    const video = { id: "a", status: "ready" as const, duration: raw as unknown as number };
    assert.throws(() => verifiedVideo(video, "a", 20));
  }
});
