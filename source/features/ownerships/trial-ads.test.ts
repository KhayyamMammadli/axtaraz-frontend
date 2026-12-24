import test from "node:test";
import assert from "node:assert/strict";
import { packageQuotes, periods } from "./package-match";
import { activateTrial, applyTrialAction, membershipSummary, nextMembershipChange, readMemberships, renewTrial, termEnd } from "./trial-membership";
import { activeVip, adEnd } from "./trial-ads";

const start = Date.UTC(2026, 6, 1);
const day = 86_400_000;
const plan = packageQuotes(60)[1];
const initial = activateTrial([], "Bağ Market", plan, start)!;
const publish = { kind: "publish", id: "ad1", title: "Banan, 1 kq", price: 350 } as const;
const vip = { kind: "vip", id: "ad1", rate: { days: 7, amount: 1000 } } as const;
const placed = applyTrialAction(initial, initial[0], publish, start)!;

test("publishing consumes one slot, VIP only debits the discounted tariff, including after reload", () => {
  const promoted = applyTrialAction(placed, placed[0], vip, start + 1)!;
  const [saved] = readMemberships(JSON.stringify(promoted));
  for (const [row, slots, credit] of [[initial[0], 200, 158], [placed[0], 199, 158], [saved, 199, 149.7]] as const) {
    const { remaining, balance } = membershipSummary(row, start + 2);
    assert.deepEqual([remaining, balance], [slots, credit]);
  }
  const ad = saved.listings![0];
  assert.equal(activeVip(ad, start + day)?.debit, 830);
  assert.equal(nextMembershipChange(saved, start + 7 * day), start + 7 * day + 1);
  assert.equal(activeVip(ad, start + 7 * day + 1), undefined);
  assert.equal(membershipSummary(saved, adEnd(ad)).remaining, 199);
  assert.equal(membershipSummary(saved, adEnd(ad)).balance, 149.7);
  assert.equal(applyTrialAction(promoted, placed[0], vip, start + 2), undefined);
});

test("empty, repeated, expired, over-limit and unaffordable actions are rejected", () => {
  for (const action of [{ ...publish, title: "  " }, { ...publish, price: 0 }, vip]) {
    assert.equal(applyTrialAction(initial, initial[0], action, start), undefined);
  }
  assert.equal(applyTrialAction(placed, placed[0], publish, start), undefined);
  assert.equal(applyTrialAction(placed, placed[0], vip, start + 24 * day), undefined);
  assert.equal(applyTrialAction(initial, initial[0], publish, termEnd(initial[0].term)), undefined);
  for (const amount of [0, -1, 20_000]) {
    assert.equal(applyTrialAction(placed, placed[0], { ...vip, rate: { days: 7, amount } }, start), undefined);
  }
  const full = { ...placed[0], listings: Array.from({ length: plan.ads }, (_, i) => ({ ...placed[0].listings![0], id: String(i) })) };
  assert.equal(applyTrialAction([full], full, publish, start), undefined);
});

test("renewal resets allowances while keeping existing ads and VIP until their own expiry", () => {
  const end = termEnd(initial[0].term);
  const renewed = renewTrial(initial, initial[0], 60, start)!;
  const rows = applyTrialAction(renewed, renewed[0], publish, end - day)!;
  const [row] = applyTrialAction(rows, rows[0], vip, end - day)!;
  const { remaining, balance } = membershipSummary(row, end);
  assert.deepEqual([remaining, balance], [200, 158]);
  assert.ok(activeVip(row.listings![0], end));
  assert.equal(applyTrialAction([row], row, { ...publish, id: "ad2" }, end), undefined);
});

test("17% applies before splitting the bill, including with zero credit and after reload", () => {
  let rows = initial;
  for (let i = 0; i < 21; i++) {
    const id = String(i);
    rows = applyTrialAction(rows, rows[0], { ...publish, id }, start)!;
    if (i < 19) rows = applyTrialAction(rows, rows[0], { ...vip, id }, start)!;
  }
  const current = rows[0];
  assert.equal(membershipSummary(current, start).balance, 0.30);
  const split = { ...vip, id: "19", confirmedExtra: 800 };
  const next = { ...split, id: "20" };
  for (const confirmedExtra of [undefined, 0, -1, 799, 830]) {
    assert.equal(applyTrialAction(rows, current, { ...split, confirmedExtra }, start), undefined);
  }
  const paid = applyTrialAction(rows, current, split, start)!;
  assert.equal(membershipSummary(paid[0], start).balance, 0);
  assert.equal(applyTrialAction(paid, current, split, start), undefined);
  assert.equal(applyTrialAction(paid, current, next, start), undefined); // stale quote from a second tab
  const final = applyTrialAction(paid, current, { ...next, confirmedExtra: 830 }, start)!;
  const [saved] = readMemberships(JSON.stringify(final));
  const { balance, remaining } = membershipSummary(saved, start);
  assert.deepEqual([balance, remaining], [0, 179]);
  const payments = saved.listings!.slice(0, 2).map(ad => ad.promotions[0]);
  assert.deepEqual(payments.map(p => [p.discount, p.debit, p.extra]), [[17, 0, 830], [17, 30, 800]]);
  payments[0].extra = 1000;
  assert.equal(readMemberships(JSON.stringify([saved])).length, 0);
});

test("a top-up cannot activate a promotion after the package expires", () => {
  const end = termEnd(initial[0].term);
  const rows = applyTrialAction(initial, initial[0], publish, end - day)!;
  assert.equal(applyTrialAction(rows, rows[0], { ...vip, confirmedExtra: 830 }, end), undefined);
});

test("a paid bump moves an ad once, keeps its expiry and VIP, and uses the discounted balance", () => {
  const promoted = applyTrialAction(placed, placed[0], vip, start)!;
  const rows = applyTrialAction(promoted, promoted[0], { ...publish, id: "new" }, start + 1)!;
  const bump = { kind: "bump", id: "ad1", confirmedExtra: 0 } as const;
  const bumped = applyTrialAction(rows, rows[0], bump, start + 2)!;
  const [saved] = readMemberships(JSON.stringify(bumped));
  assert.deepEqual(saved.listings!.map(ad => ad.id), ["ad1", "new"]);
  const top = saved.listings![0];
  assert.equal(top.bumps![0].debit, 42);
  assert.equal(adEnd(top), start + 30 * day);
  assert.equal(activeVip(top, start + 3)?.days, 7);
  const { balance, remaining } = membershipSummary(saved, start + 3);
  assert.deepEqual([remaining, balance], [198, 149.28]);
  assert.equal(applyTrialAction(bumped, rows[0], bump, start + 3), undefined);
  assert.equal(applyTrialAction(bumped, saved, bump, adEnd(top)), undefined);
});

test("one bump on Business is 36 qəpik at 28 percent off, independent of term", () => {
  for (const days of [30, 60, 90, 180]) {
    const chosen = packageQuotes(days)[3];
    const trial = activateTrial([], "Biznes", chosen, start)!;
    const rows = applyTrialAction(trial, trial[0], publish, start)!;
    const [result] = applyTrialAction(rows, rows[0], { kind: "bump", id: "ad1", confirmedExtra: 0 }, start + 1)!;
    assert.equal(result.listings![0].bumps![0].debit, 36);
  }
});

test("every term charges a listing and its promotions once, even after a reload and renewal", () => {
  for (const days of periods) for (const offer of packageQuotes(days)) {
    const context = offer.slug + " / " + days;
    const rows = activateTrial([], "Bağ Market", offer, start)!;
    const end = termEnd(rows[0].term);
    const at = end - day;
    const published = applyTrialAction(rows, rows[0], publish, at)!;
    const promoted = applyTrialAction(published, published[0], vip, at)!;
    const bump = { kind: "bump", id: publish.id, confirmedExtra: 0 } as const;
    const saved = readMemberships(JSON.stringify(applyTrialAction(promoted, promoted[0], bump, at + 1)));
    for (const [before, action] of [[rows, publish], [published, vip], [promoted, bump]] as const) {
      assert.equal(applyTrialAction(saved, before[0], action, at + 2), undefined, context);
    }
    const summary = membershipSummary(saved[0], at + 2);
    const vipCost = 10 * (100 - offer.adDiscount);
    const bumpCost = Math.round(50 * (100 - offer.adDiscount) / 100);
    assert.equal(summary.remaining, offer.ads - 1, context);
    assert.equal(summary.balance, (offer.credit * 100 - vipCost - bumpCost) / 100, context);

    const renewed = renewTrial(saved, saved[0], days, at + 3)!;
    const next = membershipSummary(renewed[0], end);
    assert.equal(next.remaining, offer.ads, context);
    assert.equal(next.balance, offer.credit, context);
    const listing = renewed[0].listings![0];
    assert.equal(adEnd(listing), at + 30 * day, context);
    assert.ok(activeVip(listing, end), context);
  }
});
