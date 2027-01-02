import { listingDestination } from "./listing-receipt";
import assert from "node:assert/strict";
import { test } from "node:test";
import { listingContact, listingChatLink, reportContext, reportSubject } from "./listing-contact";
import { lostRewardLabel, saveGuestListing, takeGuestListing, listingDraftKey, listingResult, readListingDraft, type ListingDraft } from "./listing-submission";
import { ticketLink, validTicketId } from "../support/ticket-link";
import { AD_TYPE_CONFIG } from "./ad-types";

test("F161 routes same-title ads by unique id and escaped slug", () => {
  for (const id of ["12", "13"]) {
    const url = new URL(listingChatLink(id, "flip 6 & audio"), "https://axtar.az");
    assert.equal(url.pathname, "/messages");
    assert.equal(url.searchParams.get("product_id"), id);
    assert.equal(url.searchParams.get("product_slug"), "flip 6 & audio");
    assert.equal(url.searchParams.size, 2);
  }
});

test("F166 report requires a known reason and carries the original listing address", () => {
  for (const reason of [null, undefined, " ", "fake", "Digər\n"]) assert.equal(reportSubject("51", reason), null);
  assert.equal(reportSubject("51", "Digər"), "Elan №51 · Digər");
  assert.equal(reportContext({id: "51", slug: "elan-51", title: "Sınaq"}), "Elan №51 · Sınaq\nhttps://axtar.az/ad/elan-51");
});

test("F167 support identifiers cannot be empty, fractional, boolean or unsafe", () => {
  for (const invalid of [0, -1, "1.0", "2e1", 1.5, true, {}, [9], " ", "NaN", 2 ** 54]) {
    assert.equal(validTicketId(invalid), null);
  }
  assert.equal(validTicketId("821"), 821);
  assert.equal(ticketLink(821), "/messages?view=support&ticket=821");
});

test("F177 confirmation requires a successful HTTP response and explicit success", async () => {
  assert.deepEqual(await listingResult(Response.json({ success: true }, { status: 201 })), {state:"confirmed"});
  for (const response of [
    Response.json({}), new Response("<html>"), Response.json({ success: true }, {status: 502}),
    new Response(null, { status: 504 }), new Response(null, {status: 204}),
  ]) {
    assert.deepEqual(await listingResult(response), {state:"unknown"});
  }
  const rejected = Response.json({ success: false, errors: { price: ["Qiyməti yoxlayın", "Qiyməti yoxlayın"] } }, {status:422});
  assert.deepEqual(await listingResult(rejected), {state:"rejected",message:"Qiyməti yoxlayın"});
});

test("F177 draft separates accounts and edits, and recovers category details without upload credentials", () => {
  const key = listingDraftKey(5, "offer");
  assert.equal(new Set([key, listingDraftKey(7,"offer"), listingDraftKey(5,"offer",2), listingDraftKey(5,"lost"), listingDraftKey(5,"offer",undefined,"71")]).size,5);
  const draft: ListingDraft = {
    data: { category:"71", title:"", price:"25", city:"1", description:"Sınaq", address:"", store:"personal", lostAt:"", approximateAt:"", reward:"" },
    fieldValues:{53:"1"}, coordinates:null, subway:"", rewardEnabled:false,
    plateDraft:{region:"",series:"",serial:""}, plateLayout:"long", mobileNumberDraft:{prefix:"50",digits:"1000030"},
  };
  assert.deepEqual(readListingDraft(JSON.stringify(draft)),draft);
  for (const value of [null, "{", "[]"]) assert.equal(readListingDraft(value), null);
  for (const invalid of [
    { fieldValues: { 53: 1 } }, { fieldValues: ["value"] }, { postingTopic: {} }, { offline: "false" },
    { coordinates: { latitude: 1 } }, { coordinates: { latitude: 91, longitude: 48 } },
    { coordinates: { latitude: 40, longitude: -181 } },
  ]) assert.equal(readListingDraft(JSON.stringify({ ...draft, ...invalid })), null);
});

test("F337 listing forms do not offer a schedule that the ad API drops", () => {
  for (const config of Object.values(AD_TYPE_CONFIG)) assert(!("workHours" in config));
});


test("F336 the owner profile supplies the contact without leaking a personal phone into a business ad", () => {
  const customer = { name: "Test", last_name: "User", mobile_number: "0500000000" };
  assert.deepEqual(listingContact(null), { name: "", phone: "" });
  assert.equal(listingContact(customer).phone, customer.mobile_number);
  assert.equal(listingContact(customer, "0510000000").phone, "0510000000");
  assert.deepEqual(listingContact(customer, undefined, {title: "Biznes"}), { name: "Biznes", phone: "" });
});


test("lost items display a reward only if explicitly enabled, never the placeholder price", () => {
  assert.equal(lostRewardLabel(true, "90"), "90 ₼ mükafat");
  assert.equal(lostRewardLabel(true, 0), "Mükafat var");
  assert.equal(lostRewardLabel(false, "90"), "");
  assert.equal(lostRewardLabel(undefined, "90"), "");
});

test("login handoff restores once, only to the same form, and expires without a valid session", () => {
  const old = Object.getOwnPropertyDescriptor(globalThis, "sessionStorage");
  const values = new Map<string, string>();
  const store = {
    setItem(key: string, data: string) { values.set(key, data); },
    getItem(key: string) { return values.get(key) ?? null; },
    removeItem(key: string) { values.delete(key); },
  };
  Object.defineProperty(globalThis, "sessionStorage", { value: store, configurable: true });
  try {
    const draft: ListingDraft = {
      promotion: "vip",
      data: { category:"71", title:"Mətn", price:"25", city:"1", description:"Sınaq", address:"", store:"99", lostAt:"", approximateAt:"", reward:"" },
      fieldValues:{53:"1"}, coordinates:null, subway:"", rewardEnabled:false, requestId:"9c760841-e6a1-4c8b-a09b-8b16462ce938",
      plateDraft:{region:"",series:"",serial:""}, plateLayout:"long", mobileNumberDraft:{prefix:"50",digits:"1000030"},
    };
    const path = "/ad/create?type=offer&category=71";
    const token = saveGuestListing(path, draft, 0);
    assert(token);
    assert.equal(takeGuestListing(path, "bad-key", 1), null);
    assert.equal(takeGuestListing("/ad/create?type=lost", token, 1), null);
    const restored = takeGuestListing(path, token, 1);
    assert.equal(restored?.promotion, "vip");
    assert.equal(restored?.data.title, "Mətn");
    assert.equal(restored?.data.store, "");
    assert.equal(restored?.requestId, undefined);
    assert.equal(takeGuestListing(path, token, 2), null);
    const expired = saveGuestListing(path, draft, 0);
    assert(expired);
    assert.equal(takeGuestListing(path, expired, 15 * 60 * 1000), null);
  } finally {
    if (old) Object.defineProperty(globalThis, "sessionStorage", old);
    else Reflect.deleteProperty(globalThis, "sessionStorage");
  }
});

test("F177 a pending retry must preserve the original submission key", async () => {
  for (const status of [408,409,425,503]) {
    const response = Response.json({success:false}, {status});
    assert.deepEqual(await listingResult(response), {state:"unknown"});
  }
});

test("F167 messages and attachments from a different complaint stay out of this thread", async () => {
  const {mapSupportMessage} = await import("../support/api");
  const message = {id:61, ticket_id:12, attachments:["/support-content/11/image.jpg"]};
  assert.equal(mapSupportMessage(message,11), null);
  assert.deepEqual(mapSupportMessage(message,12)?.images, []);
  assert.equal(mapSupportMessage({...message,id:true},12), null);
  assert.equal(mapSupportMessage({...message,ticket_id:"12"},12)?.id, 61);
});

test("a listing opens in the status returned by the server", async () => {
  for (const [status, expected] of [["active", "ACTIVE"], ["ENTRY", "ENTRY"], ["PENDING", "PENDING"], ["bad&x=1", "PENDING"]]) {
    const result = await listingResult(Response.json({success:true, data:{id:227, status}}));
    assert.equal(result.state, "confirmed");
    assert.equal(listingDestination(result, false), "/account/listings?status=" + expected + "&created=1&listing=227");
  }
  assert.equal(listingDestination({}, true), "/account/listings?status=PENDING&created=1&reminder=failed");
});
