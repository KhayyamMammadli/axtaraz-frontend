import assert from "node:assert/strict";
import { test } from "node:test";
import { listingAccess, searchReferrer } from "./listing-recovery";
import { callSchedule, editorDefaults, editorProblem } from "./listing-editor-fields";
import { activeSellerCount, ownerListing, productInputs, publishedFacts, salaryLabel } from "./listing-facts";
import { missingCopies, recordCopies } from "./listing-submission";
import { currentServices, serviceWindows } from "./listing-services";
import { sellerInventory } from "./seller-inventory";
import { toListings } from "./api";
import type { ListingFieldOption } from "./edit-api";
import { responseTime } from "@/features/ownerships/business-contact";
import { electronicsInventory } from "@/features/search/electronics-filters";
import { matchesLostItem } from "@/features/search/lost-item-filters";
import { matchesDiscovery } from "@/features/search/discovery-filters";
import { serviceInventory } from "@/features/search/service-filters";
import { verifiedVideo } from "@/features/uploads/upload-video";

const field = (code: string, id: number): ListingFieldOption => ({
  code, id, title: code, type: "text", options: [], required: false, placeholder: null, min: null, max: null,
});

test("F067 removed content is unavailable and a new tab only inherits a local search", () => {
  assert.equal(listingAccess("DELETED"), "removed");
  assert.equal(listingAccess("REEDIT"), "owner");
  assert.equal(listingAccess("active"), "public");
  const origin = "https://axtar.az";
  assert.equal(searchReferrer(origin + "/full-search?category=65#abc", origin), "/full-search?category=65");
  assert.equal(searchReferrer("https://other.example/full-search?category=65", origin), null);
  assert.equal(searchReferrer(origin + "/account", origin), null);
});

test("F129 storage field IDs on the last row resolve to capacities without borrowing another pair's RAM", () => {
  const storage = { ...field("storage", 43), options: [{ index: "11", value: "128 GB", disabled: false }] };
  const devices = electronicsInventory({ categoryId: "65" }, [storage]);
  const rows = Array.from({ length: 299 }, () => ({ title: "Telefon" }));
  const saved = { title: "Samsung Galaxy S24 8/128 GB", formFieldValues: { 43: "11" } };
  const options = devices.options([...rows, saved]);
  assert.equal(options.el_storage[0].value, "128-gb");
  assert.deepEqual(options.el_ram[0].combinations?.[0].ael_storage, ["128-gb"]);
  assert.deepEqual(devices.options([{ ...saved, title: "Samsung Galaxy S24 12/256 GB" }]).el_ram, []);
});

test("F133 repeating a request removes stale available intervals, even with the same filter instance", () => {
  const start = Date.UTC(2099, 4, 1);
  const search = serviceInventory({categoryId:"104"});
  const item = {title:"Xidmət", serviceSlots:[{start, end:start + 3600000}]};
  assert.equal(search.options([item]).srv_slot?.length, 1);
  assert.equal(search.options([{...item, serviceSlots:[]}]).srv_slot?.length ?? 0, 0);
});

test("F134 F135 F171 explicit unknown beats legacy fields, and daily and monthly pay stay distinct", async () => {
  const row = {id:1, id_slug:"ad", title:"Günlük maaş 50 AZN", price:50, image:"", category_id:165};
  const [daily, monthly, unknown, negotiated, lost] = await toListings([
    {...row, salary_period:"daily"}, {...row, salary_period:"monthly"},
    {...row, salary_period:null, params:{salary_period:"daily"}},
    {...row, salary_negotiable:true, price:0},
    {...row, category_id:116, title:"Mükafat verilir", ad_type:"lost", reward_enabled:null, params:{reward_enabled:true}},
  ], {countOnly:true});
  assert.deepEqual([daily, monthly, unknown].filter(item => matchesDiscovery(item,
    { categoryId:"165", attrs:{dx_salary_period:["daily"]} })), [daily]);
  assert.equal(negotiated.priceAmount, undefined);
  assert.equal(negotiated.price, "Razılaşma yolu ilə");
  assert.equal(lost.price, "");
  assert(matchesLostItem(lost,{lost_reward:["unknown"]}));
  assert(!matchesLostItem(lost,{lost_reward:["offered"]}));
});

test("F140 only active badges with a valid period survive expiry", () => {
  const rows = serviceWindows([{level:"urgent", active:"false"}, {level:"vip", ends_at:"2028-01-01T01:00Z"}, {level:"premium"}]);
  assert.deepEqual(currentServices(rows, "urgent", Date.parse("2028-01-01T01:00Z")).levels, ["premium"]);
});

test("F156 F157 F171 coded inputs restore only declared choices including zero amounts", () => {
  const facts = productInputs({model:"X",condition:"used",warranty_months:0,delivery_fee:0});
  const fields = ["model","condition","warranty_months","delivery_fee"].map(field);
  const defaults = editorDefaults("65",fields,undefined,undefined,facts);
  assert.deepEqual(defaults,{0:"X",1:"İşlənmiş",2:"0",3:"0"});
  assert.equal(editorProblem("65", fields, {...defaults,3:"3,25"}),undefined);
  assert.ok(editorProblem("65", fields, {...defaults,2:"2.5"}));
  assert.ok(editorProblem("65", fields, {...defaults,3:"3.256"}));
  assert.deepEqual(publishedFacts("65",facts,[]).slice(-2).map(item => item.value), ["Yoxdur","Ödənişsiz"]);
  const salary = {...field("salary_period", 31),options:[{index:"2",value:"daily",disabled:false}]};
  assert.deepEqual(editorDefaults("165",[salary],undefined,"daily"),{31:"2"});
  assert.equal(salaryLabel("daily"),"Günlük");
});

test("F160 empty, malformed and overlapping call times cannot become valid hours", () => {
  assert.equal(callSchedule({days:{}}), undefined);
  assert.equal(callSchedule({days:{1:["bad"]}}), undefined);
  const schedule = { timezone:"Asia/Baku", days:{7:["23:30–02:00"],1:["01:00–02:00"]} };
  assert.ok(editorProblem("65",[field("call_schedule",5)],{5:JSON.stringify(schedule)}));
  const valid = JSON.stringify({...schedule,days:{7:["23:30–02:00"]}});
  assert.deepEqual(editorDefaults("65",[field("call_schedule",5)],undefined,undefined,undefined,valid),{5:valid});
  assert.equal(callSchedule(valid)?.timezone,"Asia/Baku");
});

test("F162 F164 verified seller statistics stay independent of the current page", async () => {
  assert.equal(responseTime({sufficient:false,median_minutes:0}),undefined);
  const feed = Array.from({length:23}, (_,i) => ({id:i+1, id_slug:String(i+1), title:"Telefon", image:"", price:50}));
  const seller = {id:1, name:"Satıcı", href:"/seller/1", listingCount:activeSellerCount(23),
    responseTime:responseTime({sufficient:true,median_minutes:6})};
  for (const page of [1,2,3]) {
    const result = await sellerInventory(1,"1","",page,feed, async slug => ({
      id:slug, slug, title:"Telefon", image:"", price:"50 ₼", age:"", location:"", seller,
    }));
    assert.equal(result?.seller.listingCount,23);
    assert.equal(result?.seller.responseTime,"6 dəqiqə");
  }
});

test("F178 only requested successful copies count on either attempt", () => {
  const photos = ["cover.jpg","second.jpg","third.jpg"].map(existingName => ({existingName}));
  const copied = new Set<string>();
  const pending = recordCopies(missingCopies(photos,copied),["third.jpg","other.jpg","cover.jpg"],copied);
  assert.deepEqual(pending,["second.jpg"]);
  assert.deepEqual(recordCopies(pending,["second.jpg","second.jpg"],copied),[]);
  assert.equal(copied.size,3);
  assert.deepEqual(photos.map(item => item.existingName),["cover.jpg","second.jpg","third.jpg"]);
});

test("F187 a current per-row reason wins over a stale private notice", () => {
  const inactive = {status:"REEDIT",reason:"Köhnə"};
  const items = ["Məbləğ","Şəkil"].map(reason => ownerListing({inactive,inactive_notice:{...inactive,reason}}));
  assert.deepEqual(items.map(item => item.inactive?.reason),["Məbləğ","Şəkil"]);
});

test("F343 a rounded server duration cannot excuse an over-limit browser measurement", () => {
  assert.throws(() => verifiedVideo({id:"a",status:"ready",duration:120},"a",120.01));
});
