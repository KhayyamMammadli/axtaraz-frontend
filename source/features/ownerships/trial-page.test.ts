import test from "node:test";
import assert from "node:assert/strict";
import { activeListings, attachProfile, pageAction, trialProducts, type Ticket } from "./trial-page";
import { applyTrialAction, membershipSummary, readMemberships, type TrialMembership } from "./trial-membership";
import { listingLifetime } from "./trial-ads";

const now = Date.UTC(2026, 11, 1);
const page = { id: "sample-id", version: "version1", slogan: "Mebel" };
const business: TrialMembership = {
  name: "Çinar",
  slug: "premium",
  term: { start: now, days: 60 },
  profile: page,
  listings: [{ id: "a1", at: now, title: "Masa", price: 5000, promotions: [] }],
};

test("publishing keeps a stable page, changes only the selected membership and rejects stale edits", () => {
  const other = { ...business, name: "Ofis", profile: { ...page, id: "other" } };
  const version = { ...page, version: "version2", slogan: "Bakı" };
  const rows = attachProfile([other, business], business, version, "Yeni", now)!;
  assert.equal(rows[0], other);
  assert.equal(rows[1].profile?.id, page.id);
  assert.equal(rows[1].profile?.slogan, "Bakı");
  assert.equal(attachProfile(rows, business, version, "Köhnə", now), undefined);
  assert.equal(attachProfile(rows, rows[1], version, " OFİS ", now), undefined);
  assert.equal(attachProfile(rows, rows[1], { ...version, id: "other" }, "Yeni", now), undefined);
  assert.equal(attachProfile(rows, rows[1], version, "Yeni", now + 2 * listingLifetime), undefined);
});

test("a service or vacancy consumes one allowance, expires after 30 days and is excluded from product imports", () => {
  const service = { kind: "publish", id: "a2", price: 100, title: "Təmir", category: "service" } as const;
  const job = { ...service, id: "a3", title: "Usta", category: "job" } as const;
  const first = applyTrialAction([business], business, service, now)!;
  const [updated] = applyTrialAction(first, business, job, now)!;
  assert.equal(membershipSummary(updated, now).remaining, membershipSummary(updated, now).limit - 3);
  assert.equal(activeListings(updated, now + listingLifetime).length, 0);
  assert.equal(trialProducts(activeListings(updated, now)).length, 1);
  const start = { ...business, slug: "start" };
  assert.equal(applyTrialAction([start], start, job, now), undefined);
});

test("price updates are restricted to current active products and the right plan", () => {
  const previous = trialProducts(activeListings(business, now));
  const action = { type: "prices", previous, products: [{ ...previous[0], price: 7500 }] } as const;
  const change = { ...action, products: [...action.products] };
  const updated = pageAction(business, change, now)!;
  assert.equal(updated.listings?.[0].price, 7500);
  assert.equal(pageAction(updated, change, now), undefined);
  assert.equal(pageAction({ ...business, slug: "business" }, change, now), undefined);
  assert.equal(pageAction(business, change, now + listingLifetime), undefined);
  assert.equal(pageAction(business, { ...change, products: [{ ...previous[0], sku: "XX" }] }, now), undefined);
  assert.equal(pageAction(business, { ...change, products: [{ ...previous[0], price: -1 }] }, now), undefined);
});

test("callbacks require a valid phone, consent and a future Baku time", () => {
  const item: Ticket = {
    id: "c",
    kind: "callback",
    text: "Zəng",
    phone: "0500000000",
    created: now,
    when: "2026-12-01T04:01",
    consent: true,
  };
  const create = (ticket: Ticket) => pageAction(business, { type: "ticket", item: ticket }, now);
  assert.ok(create(item));
  assert.equal(create({ ...item, consent: false }), undefined);
  assert.equal(create({ ...item, phone: "123" }), undefined);
  assert.equal(create({ ...item, when: "2026-12-01T04:00" }), undefined);
});

test("persist a general conversation without a listing, allow a separate linked price request and close once", () => {
  const item: Ticket = { id: "m", kind: "message", text: "Çatdırılma varmı?", created: now };
  const first = pageAction(business, { type: "ticket", item }, now)!;
  assert.equal(pageAction(first, { type: "ticket", item }, now), undefined);
  const second = pageAction(first, { type: "ticket", item: { ...item, id: "p", kind: "price", ad: "a1" } }, now)!;
  assert.equal(
    pageAction(first, { type: "ticket", item: { ...item, id: "p", kind: "price", ad: "wrong" } }, now),
    undefined,
  );
  const answer = { type: "answer", id: "m", text: "Bəli", close: true } as const;
  const [saved] = readMemberships(JSON.stringify([pageAction(second, answer, now + 1)]));
  assert.equal(saved.activity?.tickets?.[0].ad, "a1");
  assert.equal(saved.activity?.tickets?.[1].answer, "Bəli");
  assert.equal(saved.activity?.tickets?.[1].closed, now + 1);
  assert.equal(pageAction(saved, answer, now + 2), undefined);
});

test("reviews are unique per account and cannot be submitted by a guest or a lower package", () => {
  const item = { user: 12, text: "Faydalıdır", stars: 5 };
  const first = pageAction(business, { type: "review", item }, now)!;
  const second = pageAction(first, { type: "review", item: { ...item, stars: 4 } }, now)!;
  assert.deepEqual(second.activity?.reviews, [{ ...item, stars: 4 }]);
  assert.equal(pageAction(first, { type: "review", item: { ...item, user: 0 } }, now), undefined);
  assert.equal(pageAction({ ...first, slug: "start" }, { type: "review", item }, now), undefined);
});

test("campaign, news and statistics are scoped and expire with the appropriate trial rights", () => {
  const item = { id: "x", type: "campaign", title: "Endirim", body: "10%", until: now + 30 } as const;
  const first = pageAction(business, { type: "article", item }, now)!;
  assert.equal(pageAction(business, { type: "article", item }, now + 30), undefined);
  assert.equal(
    pageAction({ ...business, slug: "plus" }, { type: "article", item: { ...item, type: "post" } }, now),
    undefined,
  );
  const seen = pageAction(first, { type: "view", id: "profile" }, now)!;
  const ad = pageAction(seen, { type: "view", id: "a1" }, now)!;
  const reveal = pageAction(ad, { type: "reveal" }, now)!;
  const call = pageAction(reveal, { type: "click" }, now)!;
  assert.deepEqual(call.activity?.views, { profile: 1, a1: 1 });
  assert.equal(call.activity?.calls, 1);
  assert.equal(call.activity?.reveals, 1);
  assert.equal(pageAction(call, { type: "follow" }, now + 2 * listingLifetime), undefined);
  assert.equal(pageAction(call, { type: "view", id: "a1" }, now + listingLifetime), undefined);
});

test("contact rates count each tracked profile visit once and exclude views of listings or earlier visits", () => {
  const old = { ...business, activity: { views: { profile: 35 } } };
  const seen = pageAction(old, { type: "view", id: "profile" }, now)!;
  const listing = pageAction(seen, { type: "view", id: "a1" }, now)!;
  const reveal = pageAction(listing, { type: "reveal" }, now)!;
  assert.equal(reveal.activity?.contactVisits ?? 0, 0);
  const first = pageAction(reveal, { type: "click", channel: "price", first: true }, now)!;
  const repeat = pageAction(first, { type: "click", channel: "price", first: false }, now)!;
  const call = pageAction(repeat, { type: "click", first: false }, now)!;
  assert.equal(call.activity?.trackedVisits, 1);
  assert.equal(call.activity?.contacts?.price, 2);
  assert.equal(call.activity?.calls, 1);
  const next = pageAction(call, { type: "view", id: "profile" }, now)!;
  assert.equal(next.activity?.trackedVisits, 2);
  assert.equal(next.activity?.contactVisits, 1);
});

test("trial replies match the reviewed text and customer, and an edited review invalidates the old reply", () => {
  const item = { user: 12, text: "Faydalıdır", stars: 5 };
  const first = pageAction(business, { type: "review", item }, now)!;
  const reply = { type: "reply", user: item.user, review: item.text, text: "Təşəkkürlər." } as const;
  assert.equal(pageAction(first, { ...reply, user: 13 }, now), undefined);
  assert.equal(pageAction(first, { ...reply, text: " " }, now), undefined);
  assert.equal(pageAction({ ...first, slug: "start" }, reply, now), undefined);
  const answered = pageAction(first, reply, now)!;
  assert.equal(answered.activity?.reviews?.[0].reply, reply.text);
  const edited = pageAction(answered, { type: "review", item: { ...item, text: "Əla" } }, now)!;
  assert.equal(edited.activity?.reviews?.[0].reply, undefined);
  assert.equal(pageAction(edited, reply, now), undefined);
});

test("customer input cannot supply a business reply, closed status or unrequested personal data", () => {
  const review = { user: 24, text: "Əla", stars: 5, reply: "Köhnə cavab" };
  const reviewed = pageAction(business, { type: "review", item: review }, now)!;
  assert.equal(reviewed.activity?.reviews?.[0].reply, undefined);
  const item: Ticket = { id: "1", kind: "message", text: "Salam", created: now, answer: "Cavab", closed: now, phone: "0500000000" };
  const sent = pageAction(business, { type: "ticket", item }, now)!;
  assert.deepEqual(sent.activity?.tickets, [{ id: "1", kind: "message", text: "Salam", created: now }]);
  assert.equal(pageAction(business, { type: "ticket", item: { ...item, text: "a".repeat(1001) } }, now), undefined);
});

test("a callback cannot silently move to a different day", () => {
  const item: Ticket = { id: "2", kind: "callback", text: "Zəng", phone: "0500000000", created: now, consent: true };
  for (const when of ["2027-02-29T10:00", "2027-01-01T24:00", "2027-12-01T12:60", "2027-11-31T14:00"]) {
    assert.equal(pageAction(business, { type: "ticket", item: { ...item, when } }, now), undefined);
  }
  assert.ok(pageAction(business, { type: "ticket", item: { ...item, when: "2028-02-29T10:00" } }, now));
});

test("read valid businesses alongside malformed storage without overwriting unreadable records", () => {
  for (const activity of [
    { articles: {} }, { reviews: [null] }, { support: { requests: [{}] } },
    { tickets: [{ text: "missing id" }] }, { views: { profile: -1 } }, { viewDays: { 1: null } },
  ]) {
    const raw = JSON.stringify([business, { ...business, name: "İkinci", activity }]);
    assert.deepEqual(readMemberships(raw), [business]);
    assert.throws(() => readMemberships(raw, "update"));
  }
  const saved = JSON.stringify([{ ...business, activity: { views: { profile: 10 } } }]);
  assert.equal(readMemberships(saved, "update")[0].activity?.views?.profile, 10);
});
