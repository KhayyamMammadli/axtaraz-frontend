import assert from "node:assert/strict";
import { test } from "node:test";
import { packageQuotes, periods } from "./package-match";
import { applyTrialAction, currentMembership, membershipSummary, readMemberships, renewTrial, termEnd, type TrialMembership } from "./trial-membership";
import { confirmChange, previewChange } from "./trial-package-change";

const start = Date.UTC(2026, 0, 1);
const day = 86_400_000;
const now = start + 15 * day;
const row: TrialMembership = {
  name: "Test", slug: "plus", term: { start, days: 30 },
  listings: Array.from({length:60}, (_,i) => ({
    id: String(i), at:start, price:100, title:"Test", promotions:i ? [] :
      [{at:start, days:7, amount:6024, debit:5000, discount:17}],
  })),
};
const pro = { slug:"pro", timing:"now", days:30 } as const;

test("mid-term upgrade keeps usage, charges the difference and applies the new discount", () => {
  const quote = previewChange(row, pro, now)!;
  assert.deepEqual([quote.before.currentDays,quote.before.remaining,quote.before.balance],[15,40,29]);
  assert.deepEqual([quote.amount,quote.after.limit,quote.after.remaining,quote.after.balance],[4000,200,140,69]);
  const saved = readMemberships(JSON.stringify(confirmChange([row],quote,now+1)));
  assert.equal(saved[0].slug, "pro");
  assert.equal(membershipSummary(saved[0],now+2).end,termEnd(row.term));
  assert.equal(confirmChange(saved,quote,now+3),undefined);
  const added = applyTrialAction(saved,saved[0],{kind:"publish",id:"extra",price:200,title:"New"},now+4)!;
  const promoted = applyTrialAction(added,added[0],{kind:"vip",id:"extra",rate:{days:7,amount:1000}},now+5)!;
  const summary = membershipSummary(promoted[0],now+6);
  assert.deepEqual([summary.remaining,summary.balance,summary.plan.adDiscount],[139,61.2,22]);
  assert.deepEqual(promoted[0].listings?.slice(1),row.listings);
});

test("all upgrade pairs use term prices for payment and base prices for credit", () => {
  for (const days of periods) {
    const plans = packageQuotes(days);
    for (const from of plans) for (const to of plans) {
      const business = {name:"Test",slug:from.slug,term:{start,days}};
      const quote = previewChange(business,{slug:to.slug,days,timing:"now"},start+days*day/2);
      if (to.tier <= from.tier) { assert.equal(quote,undefined); continue; }
      assert.ok(quote);
      assert.equal(quote.amount,(to.price-from.price)*50);
      assert.equal(quote.after.balance,(to.credit+from.credit)/2);
      assert.equal(quote.after.remaining,Math.floor((from.ads+to.ads)/2));
    }
  }
});

test("scheduled changes open a fresh term exactly once and allow new actions after the boundary", () => {
  for (const slug of ["start","pro"]) {
    const choice = {timing:"next",days:60,slug} as const;
    const quote = previewChange(row,choice,now)!;
    const [saved] = readMemberships(JSON.stringify(confirmChange([row],quote,now)));
    const end = termEnd(row.term);
    const before = membershipSummary(saved,end-1);
    assert.deepEqual([before.plan.slug,before.currentDays,before.remaining,before.balance],["plus",1,40,29]);
    assert.equal(previewChange(saved,choice,end-1),undefined);
    const plan = packageQuotes(60).find(p=>p.slug===slug)!;
    assert.equal(quote.amount,plan.price*100);
    const after = membershipSummary(saved,end);
    assert.deepEqual([after.plan.slug,after.days,after.remaining,after.balance],[slug,60,plan.ads,plan.credit]);
    const current = currentMembership(saved,end);
    assert.ok(applyTrialAction([saved],current,{kind:"publish",id:"new",title:"Ad",price:1},end));
    assert.ok(renewTrial([saved],current,30,end));
  }
});

test("multiple upgrades grant only the incremental difference and preserve paid renewals", () => {
  const [paid] = renewTrial([row],row,60,now)!;
  const first = previewChange(paid,pro,now)!;
  const second = previewChange(first.updated,{...pro,slug:"premium"},now+5*day)!;
  assert.equal(second.after.remaining,140+Math.floor((2500-300)*10/30));
  assert.equal(second.amount,Math.round((689-159)*100/3));
  const end = termEnd(row.term);
  const renewed = membershipSummary(second.updated,end);
  assert.deepEqual([renewed.plan.slug, renewed.limit, renewed.balance],["plus",200,158]);
});

test("expired, stale and invalid changes fail without overwriting the stored membership", () => {
  const quote = previewChange(row,pro,now)!;
  assert.equal(confirmChange([row],quote,now+day),undefined);
  assert.equal(confirmChange([{...row,listings:[]}],quote,now),undefined);
  assert.equal(previewChange(row,pro,termEnd(row.term)),undefined);
  assert.equal(previewChange(row,{...pro,days:60},now),undefined);
  assert.equal(previewChange(row,{...pro,slug:"start"},now),undefined);
  const last = previewChange(row,pro,termEnd(row.term)-1)!;
  assert.deepEqual([last.amount,last.after.remaining],[267,46]);
  assert.equal(readMemberships(JSON.stringify([{...row,upgrades:[{at:now,from:"enterprise"}]}])).length,0);
  assert.equal(readMemberships(JSON.stringify([{...row,next:{start:termEnd(row.term),days:30,slug:"unknown"}}])).length,0);
});
