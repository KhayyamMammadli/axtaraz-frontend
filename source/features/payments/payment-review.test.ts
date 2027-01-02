import assert from "node:assert/strict";
import { test } from "node:test";
import { type PaymentQuote, type PaymentStart } from "./api";
import { beginPayment, paymentAttemptKey, unresolvedAttempt } from "./payment-attempt";
import { promotionDifference, paidPackageBalance, extensionNotice, checkedQuote, checkTransaction, gatewayDestination, paymentPath, paymentTime } from "./payment-review";

const origin = "https://axtar.az";
const target = { purpose: "announcement_service", product_id: 12, item_type_id: 6 } as const;
const quote: PaymentQuote = {
  item_id: 12, service_id: 6, purpose: target.purpose, keyword: "premium", days: 7, service_title: "Premium", item_title: "JBL",
  amount: 900, amount_azn: "9.00", currency: "AZN", notice: null, extends: true,
  starts_at: "2026-12-15T21:00:00Z", ends_at: "2026-12-22T21:00:00Z",
};
const start: PaymentStart = {
  quote, gateway: { mode: "modal", url: null, token: null },
  transaction: { ...quote, status: "pending", transaction_id: "TX1234567890", payment_direction: "PashaPay",
    reference: null, paid_at: null, return_url: "/account/listings" },
};

test("F194 displays explicit timestamps in Baku and preserves preformatted local dates", () => {
  assert.match(paymentTime(quote.starts_at), /16\.12\.2026.*01:00/);
  assert.equal(paymentTime("2026-12-23 01:00:00"), "23.12.2026, 01:00");
  assert.equal(paymentTime("23.12.2026 01:00"), "23.12.2026 01:00");
  assert.equal(checkedQuote(quote, target.purpose).extends, true);
});

test("F195 limits return paths to this site and blocks malformed payment links", () => {
  for (const path of ["//example.org", "/\\example.org", "javascript:void(0)", "https://example.org", "/a/..//example.org"]) {
    assert.equal(paymentPath(path, origin, "/account"), "/account");
  }
  assert.equal(paymentPath("/ad/1?payment=old&x=2#top", origin, "/"), "/ad/1?x=2#top");
  assert.equal(gatewayDestination("/payments/pashapay?transaction=12", origin)?.origin, origin);
  assert.equal(gatewayDestination("https://pay.example/checkout", origin)?.host, "pay.example");
  for (const path of ["javascript:alert(1)", "//other.example", "http://pay.example", "https://user@pay.example", "/other", null]) {
    assert.equal(gatewayDestination(path, origin), null);
  }
});

test("F355 rejects inconsistent amounts, currency, service and transaction identifiers", () => {
  assert.doesNotThrow(() => checkTransaction(start.transaction, start));
  for (const change of [{ keyword: "vip" }, { amount: 100 }, { amount_azn: "10.00" }, { currency: "USD" }, { transaction_id: "OTHER" }, { days: 30 }]) {
    assert.throws(() => checkTransaction({ ...start.transaction, ...change }, start));
  }
  for (const change of [{ amount_azn: "-1" }, { amount_azn: "NaN" }, { purpose: "business_package" }]) {
    assert.throws(() => checkedQuote({ ...quote, ...change }, target.purpose));
  }
});

test("F357 uncertain starts are not retried automatically and reuse the original key after review", async t => {
  const key = paymentAttemptKey(target, 4);
  assert.notEqual(key, paymentAttemptKey(target, 5));
  assert.notEqual(key, paymentAttemptKey({ ...target, item_type_id: 77 }, 4));
  const sent: string[] = [];
  t.mock.method(globalThis, "fetch", async (_url: string, init: RequestInit) => {
    sent.push(new Headers(init.headers).get("Idempotency-Key")!);
    assert.equal(JSON.parse(init.body as string).amount, undefined);
    if (sent.length === 1) throw new TypeError("network");
    return Response.json({ success: true, data: start });
  });
  await assert.rejects(beginPayment(target, "/", key, false));
  await assert.rejects(beginPayment(target, "/", key, false));
  assert.equal(sent.length, 1);
  assert.ok(sent[0]);
  assert.equal(unresolvedAttempt(key), sent[0]);
  await beginPayment(target, "/", key, true);
  assert.equal(sent[0], sent[1]);
  assert.equal(unresolvedAttempt(key), undefined);
});

test("F192 F356 service overlap and confirmed extension are carried to the review", () => {
  const state = checkedQuote({ ...quote, remaining_days:3, current_ends_at:quote.starts_at,
    overlapping_benefits:["VIP","VIP"], purchase_blocked:true },target.purpose);
  assert.equal(state.currentEndsAt, quote.starts_at);
  assert.equal(state.days + state.remainingDays!,10);
  assert.equal(state.blocked,true);
  assert.deepEqual(state.overlaps,["VIP"]);
  assert.equal(checkedQuote(quote,target.purpose).remainingDays,undefined);
});

test("F357: concurrent reviewed attempts make one request and mismatched responses keep the key", async t => {
  const key = paymentAttemptKey(target, 42);
  let reply = { ...start, transaction: { ...start.transaction, amount: 123 } };
  const requests = t.mock.method(globalThis, "fetch", async () => Response.json({ success: true, data: reply }));
  const first = beginPayment(target, "/", key, true);
  const id = unresolvedAttempt(key);
  assert.ok(id);
  await Promise.all([
    assert.rejects(first, /uyğun gəlmir/),
    assert.rejects(beginPayment(target, "/", key, true), /gözləyin/),
  ]);
  assert.equal(requests.mock.callCount(), 1);
  assert.equal(unresolvedAttempt(key), id);
  reply = { ...start, transaction: { ...start.transaction, status: "unknown" } };
  await assert.rejects(beginPayment(target, "/", key, true), /statusunu/);
  assert.equal(unresolvedAttempt(key), id);
  reply = { ...start, gateway: { mode: "redirect", url: null, token: null } };
  await assert.rejects(beginPayment(target, "/", key, true), /keçidi/);
  assert.equal(unresolvedAttempt(key), id);
  reply = start;
  await beginPayment(target, "/", key, true);
  assert.equal(unresolvedAttempt(key), undefined);
});

test("F192 rejects ambiguous purchase flags and removes repeated overlap names", () => {
  const overlap = { ...quote, overlapping_benefits:[" VIP ", "VIP", " ", "Premium"], purchase_blocked:true };
  const review = checkedQuote(overlap, target.purpose);
  assert.deepEqual(review.overlaps, ["VIP","Premium"]);
  assert.equal(review.blocked, true);
  assert.throws(() => checkedQuote({ ...quote, purchase_blocked: "false" as unknown as boolean }, target.purpose));
});

test("F356 extension totals apply only to active listing extensions and compare confirmed Baku dates", () => {
  const extension = { ...quote, current_ends_at:quote.starts_at, remaining_days:3 };
  assert.equal(checkedQuote(extension,target.purpose).totalDays, 10);
  assert.equal(checkedQuote({ ...extension, extends:false },target.purpose).totalDays, undefined);
  assert.equal(checkedQuote({ ...extension, purchase_blocked:true },target.purpose).totalDays, undefined);
  assert.equal(checkedQuote({ ...extension, purpose:"business_package" },"business_package").totalDays, undefined);
  assert.equal(extensionNotice(quote.ends_at,"23.12.2026 01:00"), undefined);
  assert.match(extensionNotice(quote.ends_at,"22.12.2026 01:00")!, /fərqlənir/);
  assert.match(extensionNotice(quote.ends_at,null)!, /təsdiqlənməyib/);
});

test("F241 reads the confirmed balance for the selected business and active package only", async t => {
  const signal = new AbortController().signal;
  let account = { id:5, package:{ id:3, status:"active", ends_at:quote.ends_at }, listings:{ remaining:0 } };
  t.mock.method(globalThis,"fetch",async (url:string, init:RequestInit) => {
    assert.equal(url, "/api/my/ownerships/5");
    assert.equal(init.cache,"no-store");
    assert.equal(init.signal,signal);
    return Response.json({ success:true, data:account });
  });
  assert.equal((await paidPackageBalance(5,3,signal))?.remaining,0);
  assert.equal(await paidPackageBalance(5,6,signal),undefined);
  assert.equal((await paidPackageBalance(5,3,signal,"23.12.2026 01:00"))?.remaining,0);
  assert.equal(await paidPackageBalance(5,3,signal,"30.12.2026 01:00"),undefined);
  account = { ...account, package:{ ...account.package,status:"expired" } };
  assert.equal(await paidPackageBalance(5,3,signal),undefined);
  account = { ...account, id:7 };
  await assert.rejects(paidPackageBalance(5,3,signal));
});

test("F241 F356 same-tab returns require matching account, transaction, purpose and paid status", async () => {
  const { rememberReview, returnedReview, forgetReview } = await import("./return-review");
  const values = new Map<string,string>();
  const store = { getItem:(key:string) => values.get(key) ?? null,
    setItem:(key:string,value:string) => values.set(key,value), removeItem:(key:string) => values.delete(key) };
  const purpose = "business_package" as const;
  const plan = { purpose, ownership_id:17, package_id:3, days:7 };
  const redirect: PaymentStart = { quote:{...quote,purpose}, transaction:{...start.transaction,purpose},
    gateway:{mode:"redirect", url:"https://pay.example/", token:"never-store"} };
  rememberReview(42,plan,redirect,store);
  const pending = redirect.transaction;
  const paid = {...pending,status:"paid"};
  assert.equal(returnedReview(42,pending,store),undefined);
  assert.equal(returnedReview(43,paid,store),undefined);
  assert.equal(returnedReview(42,{...paid,transaction_id:"OTHER"},store),undefined);
  assert.equal(returnedReview(42,{...paid,purpose:target.purpose},store),undefined);
  assert.deepEqual(returnedReview(42,paid,store),{ end:quote.ends_at, plan:{businessId:17,packageId:3} });
  const [raw] = values.values();
  assert.doesNotMatch(raw,/never-store|example|amount|JBL|premium|pending/);
  forgetReview(42,pending,store);
  assert.equal(values.size,1);
  forgetReview(42,paid,store);
  assert.equal(values.size,0);
  rememberReview(42,plan,redirect,store);
  const [key] = values.keys();
  values.set(key,JSON.stringify({...JSON.parse(raw),expires:Date.now()-1}));
  assert.equal(returnedReview(42,paid,store),undefined);
  values.set(key,"{");
  assert.equal(returnedReview(42,paid,store),undefined);
  const disabled = {...store,setItem:()=>{throw new Error("disabled");}};
  assert.doesNotThrow(()=>rememberReview(42,plan,redirect,disabled));
});

test("F356 listing return carries only the extension comparison, never a package lookup", async () => {
  const { rememberReview, returnedReview } = await import("./return-review");
  let raw = "";
  const storage = { getItem:()=>raw, setItem:(_key:string,value:string)=>{raw=value;}, removeItem:()=>{} };
  const redirect: PaymentStart = {...start,gateway:{mode:"redirect",url:"https://pay.example",token:null}};
  rememberReview(1,target,{...redirect,quote:{...quote,purchase_blocked:true}},storage);
  assert.equal(raw,"");
  rememberReview(1,target,redirect,storage);
  const paid = {...start.transaction,status:"paid"};
  assert.deepEqual(returnedReview(1,paid,storage),{end:quote.ends_at,plan:undefined});
});

test("promotion price compares net cost before balance, including zero cash and partial credit", () => {
  for (const debit of [0,200,332]) {
    const review = checkedQuote({ ...quote, amount:332-debit, amount_azn:((332-debit)/100).toFixed(2),
      ad_credit:{tariff:400,discount:68,before:debit,debit,remaining:0} },target.purpose);
    assert.equal(promotionDifference(review,3.32),undefined);
    assert.deepEqual(promotionDifference(review,2.48),{confirmed:3.32,higher:true});
  }
  assert.deepEqual(promotionDifference({amountAzn:"10.00"},3.32),{confirmed:10,higher:true});
  assert.equal(promotionDifference({amountAzn:"3.00",promo:{originalAzn:"4.00"}},4),undefined);
  assert.deepEqual(promotionDifference({amountAzn:"1.00"},2),{confirmed:1,higher:false});
});

test("an ad quote and its receipt must reference the same listing, service and amount", () => {
  for (const mismatch of [{item_id: 13}, {service_id: 7}, {amount: 80}]) {
    assert.throws(() => checkedQuote({...quote, ...mismatch}, target));
    assert.throws(() => checkTransaction({...start.transaction, ...mismatch}, start));
  }
});

test("a VIP upgrade only accepts the net amount after service credit and ad balance", () => {
  const plan = { active: { vip: "2027-01-09T10:00:00+04:00" }, price: 664, saving: 166,
    included: 0, extra: 0, queued: false, vip_seconds: 0, bonus: 14 };
  const upgrade = { ...quote, promotion_plan: plan, amount: 330, amount_azn: "3.30",
    ad_credit: { tariff: 800, discount: 302, before: 168, debit: 168, remaining: 0 } };
  assert.equal(checkedQuote(upgrade, target).plan?.saving, 166);
  assert.throws(() => checkedQuote({ ...upgrade, promotion_plan: { ...plan, saving: 167 } }, target));
});

test("a combined payment checks every quoted and paid service, even at an identical total", () => {
  const request = { purpose: target.purpose, product_id: 12, item_type_ids: [7, 6] };
  assert.equal(paymentAttemptKey(request, 2), paymentAttemptKey({ ...request, item_type_ids: [6, 7] }, 2));
  const dates = { starts_at: quote.starts_at, ends_at: quote.ends_at };
  const items = [
    { ...dates, type: "premium" as const, id: 6, price: 800, tariff: 800, saving: 0 },
    { ...dates, type: "bump" as const, id: 7, price: 300, tariff: 300, saving: 200 },
  ];
  const plan = { items, price: 1100, saving: 200, active: {}, included: 14, extra: 7, bonus: 14, queued: false, vip_seconds: 0 };
  const bundle = { ...quote, keyword: "listing_bundle", promotion_plan: plan };
  assert.equal(checkedQuote(bundle, request).amountAzn, "9.00");
  assert.throws(() => checkedQuote(bundle, target));
  assert.throws(() => checkedQuote(quote, request));
  assert.throws(() => checkedQuote(bundle, { ...request, item_type_ids: [6, 8] }));
  assert.throws(() => checkedQuote({ ...bundle, promotion_plan: { ...plan, items: [items[0], items[0]] } }, request));
  const transaction = { ...start.transaction, ...bundle };
  const expected = { ...start, transaction, quote: bundle };
  checkTransaction(transaction, expected);
  assert.throws(() => checkTransaction({ ...transaction, promotion_plan: { ...plan, items: [items[0], { ...items[1], id: 8 }] } }, expected));
});
