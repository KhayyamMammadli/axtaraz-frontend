import assert from "node:assert/strict";
import { test } from "node:test";
import { verifiedVideo, VideoUploadError } from "@/features/uploads/upload-video";
import { relatedListings } from "./related-listings";
import { validLostInterval } from "./listing-submission";
import { localMobileNumberText, parseMobileNumber } from "./mobile-numbers";
import { filterBusinessInventory } from "@/features/ownerships/business-inventory";
import { businessDirectory } from "@/features/ownerships/filter-config";
import type { ListingProduct } from "./api";
import type { Listing } from "./data";

const listing = (id: string, title: string): Listing => ({id, slug:id, title, image:"", age:"", price:"", location:""});
const product = (id: number, category_id: number, ad_type: string, status = "active"): ListingProduct => ({
  id, category_id, ad_type, status, id_slug: String(id), title:"Dinamik JBL", image:"", price:50,
});

test("F154 a model match ranks first, unrelated earbuds, repeated and inactive listings are removed", () => {
  const inactive = {...listing("4","JBL Flip 6"), inactive:{status:"off", label:"", reason:""}};
  const rows = [listing("1","JBL qulaqlıq"), listing("2","Bluetooth dinamik"), listing("3","JBL Flip 6 qara"), inactive];
  assert.deepEqual(relatedListings("JBL Flip 6", [...rows, rows[2]]).map(item => item.id), ["3","2"]);
});
test("F172 Baku local time does not depend on browser time zone", () => {
  const now = Date.parse("2026-12-01T00:00Z");
  assert.equal(validLostInterval("2026-12-01T04:00","",now), true);
  assert.equal(validLostInterval("2026-12-01T04:01","",now), false);
  assert.equal(validLostInterval("2026-12-01T03:59","2026-12-01T04:00",now), true);
  assert.equal(validLostInterval("2026-12-01T03:59","2026-12-01T03:58",now), false);
  assert.equal(validLostInterval("","",now), false);
});
test("F341 international phone paste is normalized; an extra digit is rejected", () => {
  for (const text of ["+994 55 123 45 67","00994551234567","055 123-45-67"]) {
    const number = parseMobileNumber(text);
    assert.ok(number);
    assert.equal(localMobileNumberText(number), "055 123 45 67");
  }
  assert.equal(parseMobileNumber("+994 55 123 45 678"),undefined);
});
test("F206 F207 only one active business is shown with alternative spelling", () => {
  const business = { id: 1, status: "active", level: "start", recommended: false, title:"Şəkidə Gülçü" };
  const rows = businessDirectory([business,{...business, recommended:true}],{title:"sekide gulcu"}).results;
  assert.equal(rows.length,1);
  assert.equal(rows[0].recommended,true);
});
test("F215 F216 each facet ignores its own selection, respecting the query and other facets", () => {
  const inventory = [product(1, 3, "offer"), product(2, 3, "wanted"), product(3, 4, "wanted"), product(4, 3, "lost", "finished")];
  const results = filterBusinessInventory(inventory, {page:1, query:"JBL", categoryIds:[3], adType:"wanted"});
  assert.deepEqual(results.items.map(item => item.id),[2]);
  assert.deepEqual([...results.typeCounts], [["offer",1],["wanted",1]]);
  assert.deepEqual([...results.categoryCounts], [[3,1],[4,1]]);
  assert.equal(results.count,3);
  assert.equal(results.total,1);
  const empty = filterBusinessInventory(inventory,{page:1,query:"Xiaomi"});
  assert.equal(empty.categoryCounts.size,0);
  assert.equal(empty.typeCounts.size,0);
});

test("F343 only the same video with a confirmed ready status can be attached", () => {
  const ready = { id:"a", status:"ready" as const, duration:60 };
  assert.equal(verifiedVideo(ready, "a"), ready);
  assert.throws(() => verifiedVideo(ready, "b"), VideoUploadError);
  for (const status of ["uploading","processing","failed"] as const) {
    assert.throws(() => verifiedVideo({...ready, status}, "a"), VideoUploadError);
  }
  for (const duration of [undefined, null, Infinity, NaN, -2, 0, 120.01, 181]) {
    assert.throws(() => verifiedVideo({...ready, duration}, "a"), VideoUploadError);
  }
});


test("F154 related listings prioritize matching intent and exclude malformed links", () => {
  const offer = { ...listing("2", "PlayStation 5"), adType: "offer" as const };
  const wanted = { ...listing("3", "PlayStation 4"), adType: "wanted" as const };
  const invalid = { ...listing("1", "Xbox"), slug: "../invalid" };
  const duplicate = { ...offer, id: "7" };
  const dots = { ...offer, id: "8", slug: ".." };
  assert.deepEqual(relatedListings("Xbox", [wanted, invalid, offer, duplicate, dots], "offer").map(row => row.id), ["2", "3"]);
});
