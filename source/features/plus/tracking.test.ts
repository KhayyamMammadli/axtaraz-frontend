import { test } from "node:test";
import assert from "node:assert/strict";
import { fitsTerm, subscriptionEnd, nextCheck, observe, reconcile, subscriptionTarget, supportsPriceHistory, validPrices, validSubscriptions, type PriceWatch, type Subscription } from "./tracking";

const since = new Date(2026, 0, 31, 12).getTime();
const day = 86_400_000;
const sub: Subscription = {
  href: "/full-search?category=57", label: "Avtomobillər", frequency: "daily",
  paused: false, known: ["1", "2"], unread: [], since,
};

test("price history remains restricted to cars and real estate", () => {
  for (const id of ["3", "31", "79", "80", "81", "82", "83", "84", "57"]) assert(supportsPriceHistory(id));
  for (const id of ["1", "65", "71", "0", undefined]) assert(!supportsPriceHistory(id));
});

test("all listing categories support saved searches independently of price history", () => {
  for (const category of ["1", "2", "3", "4", "18", "57", "65", "71", "107"]) {
    const href = "/full-search?category=" + category;
    assert.equal(subscriptionTarget(href)?.href, href);
    assert.equal(validSubscriptions([{ ...sub, href }]).length, 1);
  }
  const target = subscriptionTarget("/full-search?category=79&a69=3722&price_to=300000&location=Bakı&page=2&sort=cheap&token=bad", "Mənzillər");
  assert(target?.href.includes("a69=3722"));
  assert.equal(target?.href, subscriptionTarget(target!.href)?.href);
  assert(!/page|sort|token/.test(target!.href));
  assert.match(target!.label, /Bakı/);
  assert.equal(subscriptionTarget("/full-search?category=57&photo=123"), undefined);
  for (const query of ["", "page=2&sort=cheap", "category=0", "category=71&tel_digits=1234567", "title=0551234567"]) {
    assert.equal(subscriptionTarget("/full-search?" + query), undefined);
  }
});

test("filters with different prices stay distinct, changing sort or page does not duplicate a search", () => {
  const link = "/full-search?category=57&title=Prius&a15=7692&price_to=25000";
  const first = subscriptionTarget(link);
  assert(first);
  assert.equal(first.href, subscriptionTarget(link + "&sort=newest&page=3")?.href);
  assert.notEqual(first.href, subscriptionTarget(link.replace("25000","29000"))?.href);
  assert(first.href.includes("a15=7692"));
});

test("scheduled checks detect replaced matches even at equal totals and never repeat seen rows", () => {
  assert.equal(reconcile(sub, ["1","3"], since + day - 1), sub);
  const digest = reconcile(sub, ["3", "1", "3"], since + day);
  assert.deepEqual(digest.unread, ["3"]);
  assert.deepEqual(reconcile({...digest, unread: []}, ["3","1","2"], since + 2*day).unread, []);
  assert.deepEqual(reconcile({...sub, paused: true}, ["4"], since + day).unread, []);
  assert.equal(nextCheck(since, "weekly"), since + day * 7);
  assert.equal(nextCheck(since, "monthly"), new Date(2026, 1, 28, 12).getTime());
  assert.equal(nextCheck(since, "instant"), since);
});

test("price tracking records distinct observations and handles rises and drops in order", () => {
  const initial: PriceWatch = { href: "/ad/x", label: "x", points: [], watching: true };
  const first = observe(initial, 180000, since);
  assert.equal(observe(first, 180000, since + 1), first);
  assert.equal(observe(first, 0, since + 2), first);
  const raised = observe(first, 190000, since + day);
  assert.equal(raised.drop, undefined);
  assert.equal(observe(raised, 170000, since), raised);
  const lowered = observe(raised, 185000, since + 2 * day);
  assert.equal(lowered.drop, 5000);
  assert.equal(lowered.points.length, 3);
  assert.equal(observe({...lowered, watching:false}, 180000, since + 3 * day).drop, undefined);
  assert.deepEqual(validPrices([lowered, {...lowered, href:"//bad.com"}, {...lowered, points:[null]}]), [lowered]);
});

test("invalid browser data and unsafe destinations are rejected", () => {
  assert.deepEqual(validSubscriptions([sub, null, {...sub, frequency:"other"}, {...sub, href:"https://example.com"}, {...sub, href:"/full-search?category=0"}]), [sub]);
});

test("limited alerts end on time without automatic renewal, unlimited alerts remain", () => {
  const expiresAt = subscriptionEnd(5, since)!;
  assert.equal(expiresAt, since + 5 * day);
  assert.equal(subscriptionEnd(0, since), undefined);
  assert.equal(fitsTerm("weekly", expiresAt, since), false);
  assert.equal(fitsTerm("daily", expiresAt, since), true);
  assert.equal(fitsTerm("monthly", subscriptionEnd(30, since), since), true);
  const limited = { ...sub, expiresAt };
  assert.deepEqual(validSubscriptions([limited], expiresAt - 1), [limited]);
  assert.deepEqual(validSubscriptions([limited, sub, {...limited, expiresAt:"bad"}], expiresAt), [sub]);
  assert.equal(reconcile(limited, ["3"], expiresAt), limited);
  assert.equal(reconcile(limited, ["3"], since + day).expiresAt, expiresAt);
});

test("keyword and location searches work without a category", () => {
  assert.deepEqual(subscriptionTarget("/full-search?title=JBL+Flip+6&sort=cheap"), {
    href: "/full-search?title=jbl+flip+6", label: "JBL Flip 6",
  });
  const target = subscriptionTarget("/full-search?location=Bakı&price_from=200&price_to=300");
  assert(target);
  assert.match(target.label, /Bakı · 200–300/);
  assert.equal(subscriptionTarget(target.href)?.href, target.href);
});

test("saved searches preserve combinations, including multi-select and ranges", () => {
  for (const filters of [
    "category=65&ael_brand=samsung,xiaomi&ael_storage=128-gb&adx_mobile_network=5g&price_to=1200",
    "category=69&ael_ram=16-gb&ael_brand=asus,lenovo&adx_drive_type=ssd",
    "category=107&asrv_type=written,editing&asrv_certification=notarial",
    "category=71&tel_prefix=50&tel_digits=7%3F7",
    "category=57&a12=3841&a13=camry&price_from=20000&price_to=25000&r20=2015~2022",
    "category=79&a69=3722&price_to=300000&location=Bakı&metro=Gənclik",
  ]) {
    const target = subscriptionTarget("/full-search?" + filters);
    assert(target, filters);
    const params = new URLSearchParams(target.href.split("?")[1]);
    for (const [key, value] of new URLSearchParams(filters)) assert.equal(params.get(key), value, key);
    assert.equal(subscriptionTarget(target.href)?.href, target.href);
  }
  const car = subscriptionTarget("/full-search?category=57&a12=3841&a13=camry", "Avtomobillər", "Toyota · Camry");
  assert.equal(car?.label, "Avtomobillər · Toyota · Camry");
});

test("browser tracking rejects invalid dates, non-text frequencies and directory paths", () => {
  const row = { href: "/ad/42", label: "Ev", watching: true, points: [{ at: since, amount: 100 }] };
  assert.deepEqual(validPrices([row]), [row]);
  for (const href of ["/ad/.", "/sample-ad/%2E.", "/ad/\u0000"]) {
    assert.deepEqual(validPrices([{ ...row, href }]), []);
  }
  assert.deepEqual(validPrices([{ ...row, points: [{ at: Number.MAX_SAFE_INTEGER, amount: 20 }] }]), []);
  assert.deepEqual(validSubscriptions([{ ...sub, frequency: { toString: null } }, { ...sub, since: Number.MAX_SAFE_INTEGER }]), []);
});
