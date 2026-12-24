import { test } from "node:test";
import assert from "node:assert/strict";
import { packageQuotes, periods } from "./package-match";
import {
  amountInCoins, appendAnswers, campaignLink, customerGroups, emptyWorkspace, exampleRequests,
  lastStep, money, recordedSale, report, workspacePlan, type Step,
} from "./owner-workspace";

test("all package durations give the same owner tools in preview and profile", () => {
  for (const days of periods) for (const plan of packageQuotes(days)) {
    const profile = workspacePlan(plan.name);
    const preview = workspacePlan("", plan.ids);
    for (const id of [23, 45, 46, 47, 48, 54, 66, 67, 78]) {
      assert.equal(profile.has(id), plan.ids.has(id));
      assert.equal(preview.has(id), profile.has(id));
    }
    assert.equal(profile.staff, plan.staff);
    assert.equal(preview.staff, plan.staff);
    assert.equal(profile.has(78), plan.slug === "enterprise");
  }
  assert.equal(workspacePlan("Biznes").has(66), true);
  assert.equal(workspacePlan("unknown").has(23), false);
  assert.equal(workspacePlan("Enterprise", new Set()).has(78), false);
});

test("unrelated customers do not merge on display name", () => {
  const rows = exampleRequests(0).map(row => ({ ...row, person: "Aysel" }));
  assert.deepEqual(customerGroups(rows).map(group => group.length), [2, 1]);
  const guests = rows.map(row => ({ ...row, clientId: undefined }));
  assert.equal(customerGroups(guests).length, 3);
  assert.equal(customerGroups(guests.map(row => ({ ...row, phone: "+994500000000" }))).length, 1);
});

test("prices use integer qəpik and reject malformed or excessive amounts", () => {
  assert.equal(amountInCoins("20,10"), 2010);
  assert.equal(money(amountInCoins("7.1")!), "7,10 ₼");
  for (const amount of ["", "1.2.3", "1e3", "1 2", "-10", "5,001", "9999999999"]) {
    assert.equal(amountInCoins(amount), undefined);
  }
});

test("reports count only the current sale once and isolate other campaigns and versions", () => {
  const [row, other] = exampleRequests(0);
  const ad = { name: "Yaz", cost: 10000, visits: 2 };
  const step: Step = { stage: "won", at: 1, amount: 40000, note: "", source: ad.name };
  const first = recordedSale(emptyWorkspace(), row, step);
  const updated = recordedSale(first, row, { ...step, at: 2 });
  const rows = [row, { ...other, source: "Qış" }];
  assert.deepEqual(report(updated, rows, ad), { leads: 1, sales: 1, revenue: 40000, perLead: 10000, ratio: "4,00" });
  assert.equal(lastStep(first, row)?.at, 1);
  assert.equal(lastStep(updated, { ...row, version: 2 }), undefined);
  const reopened = recordedSale(updated, row, { ...step, stage: "new", amount: 0 });
  assert.equal(report(reopened, rows, ad).revenue, 0);
  assert.equal(report(reopened, [], ad).perLead, undefined);
  assert.equal(report(updated, rows, { ...ad, cost: 0 }).ratio, undefined);
});

test("campaign links only carry the encoded campaign name", () => {
  const url = new URL(campaignLink("https://axtar.az/ownerships/1?draft=1#test", "Yaz & Yay"));
  assert.deepEqual([...url.searchParams], [["utm_campaign", "Yaz & Yay"]]);
  assert.equal(url.hash, "");
});

test("optional questions preserve the original message and omit blank answers", () => {
  assert.equal(appendAnswers("Mebel", ["Ölçü?", "Say?"], ["  ", " 3 "]), "Mebel\nSay? — 3");
  assert.equal(appendAnswers("Mebel", [], []), "Mebel");
});
