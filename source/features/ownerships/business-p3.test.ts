import assert from "node:assert/strict";
import { test } from "node:test";
import { comparablePrices, comparableTraffic, pricesById, initialDelivery, reportPeriod } from "./advanced-analysis";
import { lastStockChange, preview, sheetKeys } from "./advanced-bridge";
import { deadline, updateHelp, validTargets, type HelpRequest } from "./advanced-support-trial";
import { blankTrialFields, restoreFields } from "./package-trial-form";
import { profileColors } from "./profile-brand";
import { emptyShop, exampleProducts, pay, quantity, refund } from "./shop-trial";
import { workspacePlan } from "./owner-workspace";

test("P3 · compare only distinct firms from the same region, period and sector", () => {
  const segment = { sector: "Təhsil", region: "Bakı", period: 30 };
  const sample = { ...segment, id: "mine", visits: 10, contacts: 2 };
  const peers = ["1", "2", "3", "4"].map(id => ({ ...sample, id }));
  const rows = [...peers, peers[0], sample, { ...sample, id: "5", period: 7 }, { ...sample, id: "6", region: "Gəncə" },
    { ...sample, id: "7", sector: "Təmir" }];
  assert.deepEqual(comparableTraffic(rows, "mine", segment), { count: 4, rate: undefined });
  assert.equal(comparableTraffic([...rows, { ...sample, id: "8" }], "mine", segment).rate, 20);
});

test("P3 · same price on different listings counts twice, self, expired and different variants are excluded", () => {
  const base = { id: "1", owner: "other", variant: "brand-model-year", active: true, price: 300 };
  const prices = comparablePrices([base, base, { ...base, id: "2" }, { ...base, id: "3", owner: "mine" },
    { ...base, id: "4", active: false }, { ...base, id: "5", variant: "other" }], { owner: "mine", variant: base.variant });
  assert.deepEqual(prices, [300, 300]);
  assert.deepEqual(pricesById("11 40\n12 42,5\n13 42,50\n12 42", new Set(["11"])),
    { amounts: [4250, 4250], ignored: 2 });
  assert.equal(pricesById("11 30 AZN", new Set()), undefined);
});

test("P3 · an exported listing and its bare code are the same in price comparisons", () => {
  const prices = pricesById("el-1001 29\n1001 30\n#EL-32 9\n32 11\n33 9", new Set(["1001"]));
  assert.deepEqual(prices, { amounts: [900, 900], ignored: 3 });
});

test("P3 · scheduled reports combine the branch, source and full period and deduct refunds", () => {
  const row = { date: "2026-05-03", amount: 450, name: "A", label: "M-1", branch: "Bakı", status: "Ödənildi" };
  const report = reportPeriod({ ...initialDelivery, branch: "Bakı", source: "products" }, Date.parse("2026-05-04T09:00:00+04:00"),
    [row, { ...row, branch: "Şəki" }, { ...row, label: "X-1" }, { ...row, date: "2026-05-04" }, { ...row, amount: -450, status: "Qaytarıldı" }]);
  assert.equal(report.rows.length, 2);
  assert.equal(report.revenue, 0);
});

test("P3 · import requires present columns and rejects superseded stock after a sale, refund or sync", () => {
  const at = Date.parse("2026-05-01T10:00:00Z");
  const paid = pay(quantity({ ...emptyShop, products: exampleProducts }, "A101", 2), at);
  const original = { kod: "A101", say: 20, status: "təsdiq" };
  assert.equal(preview([original], sheetKeys, "təsdiq", [], "add"), undefined);
  const times = lastStockChange(paid, new Map());
  assert.equal(preview([original], sheetKeys, "təsdiq", paid.products, "stock", times)!.count, 0);
  const check = (offset: number, clock = times) => preview([{ ...original, yenilenib: new Date(at + offset).toISOString() }],
    sheetKeys, "təsdiq", paid.products, "stock", clock, at + 500)!;
  assert.equal(check(0).count, 0);
  assert.equal(check(600).count, 0);
  const updated = check(100);
  assert.equal(updated.count, 1);
  assert.equal(check(50, updated.revisions).count, 0);
  assert.equal(check(150, lastStockChange(refund(paid, 1, at + 200), updated.revisions)).count, 0);
});

test("P3 · Enterprise branding persists locally and rejects unsafe color strings", () => {
  const draft = blankTrialFields();
  draft.data.profileColor = "#086551";
  assert.equal(restoreFields(draft)?.data.profileColor, "#086551");
  assert.equal(profileColors("url(x)"), undefined);
  assert.equal(profileColors("#086551")?.["--b-accent"], "#086551");
  assert.notEqual(profileColors("#ffffff")?.["--b-accent"], "#ffffff");
  assert.equal(profileColors("#ffffff")?.["--profile-color"], "#ffffff");
  for (const id of [75, 76, 77, 79, 80, 81]) {
    assert.equal(workspacePlan("Premium").has(id), false);
    assert.equal(workspacePlan("Enterprise").has(id), true);
  }
  assert.equal(workspacePlan("Premium").has(74), true);
});

test("P3 · support tracks response and resolution separately without inventing contractual targets", () => {
  const item: HelpRequest = { id: 1, opened: 0, topic: "custom", text: "Sorğu" };
  assert.equal(validTargets(4, 1), false);
  assert.equal(validTargets(1, 3), true);
  assert.equal(updateHelp(item, "resolve", 5), item);
  const assigned = updateHelp(item, "assign", 50);
  const answered = updateHelp(assigned, "answer", 3600000);
  assert.equal(updateHelp(answered, "answer", 4000000), answered);
  const resolved = updateHelp(answered, "resolve", 10800001);
  assert.equal(resolved.manager, assigned.manager);
  assert.equal(deadline(0, 1, resolved.answered, 20000000).state, "Vaxtında");
  assert.equal(deadline(0, 3, resolved.resolved, 20000000).state, "Gecikib");
  assert.equal(deadline(0, 3, undefined, 20000000).state, "Vaxt keçib");
});
