import { test } from "node:test";
import assert from "node:assert/strict";
import { fitsTerm, subscriptionEnd, nextCheck, observe, reconcile, subscriptionTarget, supported, validPrices, validSubscriptions, type PriceWatch, type Subscription } from "./tracking";

const since = new Date(2026, 0, 31, 12).getTime();
const day = 86_400_000;
const sub: Subscription = {
  href: "/full-search?category=57", label: "Avtomobillər", frequency: "daily",
  paused: false, known: ["1", "2"], unread: [], since,
};

test("subscriptions allow filter-only saved searches in property and cars, exclude other categories", () => {
  for (const id of ["3", "31", "79", "80", "81", "82", "83", "84", "57"]) assert(supported(id));
  for (const id of ["1", "65", "71", "0", undefined]) assert(!supported(id));
  const target = subscriptionTarget("/full-search?category=79&a69=3722&price_to=300000&location=Bakı&page=2&sort=cheap&token=bad", "Mənzillər");
  assert(target?.href.includes("a69=3722"));
  assert.equal(target?.href, subscriptionTarget(target!.href)?.href);
  assert(!/page|sort|token/.test(target!.href));
  assert.match(target!.label, /Bakı/);
  assert.equal(subscriptionTarget("/full-search?category=57&photo=123"), undefined);
  assert.equal(subscriptionTarget("/full-search?category=65"), undefined);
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
  assert.deepEqual(validSubscriptions([sub, null, {...sub, frequency:"other"}, {...sub, href:"https://example.com"}, {...sub, href:"/full-search?category=65"}]), [sub]);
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
