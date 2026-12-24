import test from "node:test";
import assert from "node:assert/strict";
import { packageQuotes, periods } from "./package-match";
import { activateTrial, currentMembership, membershipSummary, nextMembershipChange, readMemberships, renewTrial, termEnd } from "./trial-membership";

const now = Date.UTC(2026, 3, 22);
const day = 86400000;

test("trial activation survives reload and never trusts client price or balances", () => {
  for (const period of periods) for (const plan of packageQuotes(period)) {
    const rows = activateTrial([], "Bağ Market", plan, now)!;
    const [row] = readMemberships(JSON.stringify([{...rows[0], balance: 1, price: 1}]));
    const summary = membershipSummary(row, now);
    assert.deepEqual([summary.days, summary.remaining, summary.balance, summary.plan.price],
      [period, plan.ads, plan.credit, plan.price]);
    assert.equal(activateTrial(rows," BAĞ  MARKET ",plan,now+1000), undefined);
    assert.equal(activateTrial(rows,"Başqa biznes",plan,now)?.length,2);
    assert.equal(summary.end,now+period*day);
  }
});

test("early renewal protects the remaining time and separates term allowances", () => {
  const plan = packageQuotes(60)[1];
  const rows = activateTrial([], "Test", plan, now)!;
  const next = renewTrial(rows, rows[0], 30, now+10*day)!;
  const [row] = readMemberships(JSON.stringify(next));
  const summary = membershipSummary(row,now+10*day);
  assert.deepEqual([summary.days,summary.remaining,summary.balance],[80,200,158]);
  assert.equal(renewTrial(next,rows[0],60,now+10*day),undefined);
  assert.equal(renewTrial(next,rows[0],30,summary.end),undefined);
  const after = membershipSummary(row,summary.end);
  assert.deepEqual([after.days,after.remaining,after.balance,after.next],[30,100,79,undefined]);
  assert.ok(renewTrial(next,currentMembership(row,summary.end),60,summary.end));
});

test("expiry and reactivation use exact timestamps and reject invalid terms", () => {
  const rows = activateTrial([], "Test", packageQuotes(30)[0], now)!;
  const end = termEnd(rows[0].term);
  assert.equal(membershipSummary(rows[0],end-1).days,1);
  assert.equal(nextMembershipChange(rows[0], now + 1000), now + day);
  assert.equal(nextMembershipChange(rows[0], end - 100), end);
  assert.equal(nextMembershipChange(rows[0], end), Infinity);
  const expired = membershipSummary(rows[0],end);
  assert.deepEqual([expired.days,expired.remaining,expired.balance],[0,0,0]);
  assert.equal(renewTrial(rows,rows[0],31,end),undefined);
  assert.equal(renewTrial(rows,rows[0],90,end+day)?.[0].term.start,end+day);
  assert.equal(readMemberships('[null,{},{"name":"Bir","slug":"fake"}]').length,0);
});
