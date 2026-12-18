import assert from "node:assert/strict";
import test from "node:test";
import { accountPages } from "./account-pages";
import { expenseRowKey, periodChange, levelInquiries, comparableTotal, hasCurrentPeriod, validCount, costDate, expenseReport, previousPeriod, ratio, medianDuration, dailyComparison, periodBreakdown, refundLabel } from "./report-values";

test("F191 F201 customer pages deduplicate boundaries and keep page order", async t => {
  t.mock.method(globalThis, "fetch", async (url: string) => {
    const page = Number(new URL(url,"https://example.org").searchParams.get("page"));
    assert.match(url, /status=ACTIVE/);
    return Response.json({ data: { items: [{ id: page }, { id: page + 1 }], meta: { last_page: 4 } } });
  });
  assert.deepEqual((await accountPages("/api/my/ads?status=ACTIVE", new AbortController().signal)).map(x => x.id), [1,2,3,4,5]);
});
test("F199 F200 F201 filter both calendar endpoints, use cents and subtract a refund once", () => {
  const base = { id: "1", transaction_id: "pay123", paid_at: "15.12.2026 23:55", kind: "user" as const, cost: "1.13" };
  const input = [base, { ...base, kind: "business" as const, cost: "2.30" }, { ...base, cost: "-0.10", status: "refunded" },
    { ...base, transaction_id: "other" }, { ...base, paid_at: "2026-12-17" }];
  assert.equal(costDate("2026-12-15T21:23:00Z"), "2026-12-16");
  assert.deepEqual(expenseReport(input, "PaY","2026-12-15","2026-12-16").totals,
    { count: 3, user: "1.03", business: "2.30", total: "3.33", refunded: "0.10" });
  assert.throws(() => expenseReport([{ ...base, cost: "unknown" }], "", "", ""));
});
test("F202 F323 comparison requires consecutive dates and crosses the year boundary", () => {
  const rows = ["2025-12-31","2026-01-01","2026-01-02"].map(date => ({ date }));
  assert.deepEqual(previousPeriod(rows,"2026-01-03",3), rows);
  assert.deepEqual(previousPeriod(rows,"2026-01-03",4), []);
});
test("F203 F324 F328 do not present missing values as zero conversion", () => {
  assert.equal(ratio(undefined, 100, true), "—");
  assert.equal(ratio(2, 0), "—");
  assert.equal(ratio(5, 10, true), "50%");
  assert.equal(ratio(0, 10, true), "0%");
});

test("F199 two partial refunds against one transaction, with one repeated event", () => {
  const sale = { id:"1", kind:"business" as const, cost:"100", transaction_id:"payment1", paid_at:"2026-12-10" };
  const first = { ...sale, id:"2", original_transaction_id:"payment1", transaction_id:"return1", refund_id:"ref1", cost:"20" };
  const other = { ...first, id:"3", refund_id:"ref2", transaction_id:"return2" };
  const report = expenseReport([sale, first, other, first],"payment1","","");
  assert.equal(report.totals.total,"60.00");
  assert.equal(report.totals.count,3);
  assert.equal(refundLabel(first,[sale]),"Qismən geri ödəniş");
  assert.equal(refundLabel({...first,cost:"100"},[sale]),"Tam geri ödəniş");
  assert.throws(()=>expenseReport([first,{...first,cost:"30"}],"","",""));
});

test("F204 F205 F324 F326 validate confirmed denominators, cents, median, active days", () => {
  const rows = [{keyword:"vip",cost:"1.99",count:1},{keyword:"premium",cost:"2.01",count:2}];
  const costs = {period:"4.00", period_count:3, period_by_keyword:rows};
  assert.deepEqual(periodBreakdown(costs),rows);
  assert.equal(periodBreakdown({...costs,period:"4.01"}),undefined);
  assert.equal(periodBreakdown({...costs,period_count:2}),undefined);
  assert.equal(medianDuration(30),"30 san");
  assert.equal(medianDuration(undefined),undefined);
  assert.equal(dailyComparison(80,8),"10");
  assert.match(dailyComparison(80,8,5),/100/);
  assert.equal(ratio(20,5),"4");
  assert.equal(ratio(20,0),"—");
});

test("F202 keeps leap days, rejects duplicate days and inconsistent range endpoints", () => {
  const rows = ["2024-02-28", "2024-02-29", "2024-03-01"].map(date => ({ date }));
  const range = { from: "2024-02-28", to: "2024-03-01", days: 3 };
  assert.ok(hasCurrentPeriod(rows, range));
  assert.equal(hasCurrentPeriod([rows[0], rows[0], rows[2]], range), false);
  assert.equal(hasCurrentPeriod(rows, { ...range, from: "2024-02-27" }), false);
  assert.deepEqual(previousPeriod(rows, "2024-02-30", 2), []);
  assert.deepEqual(previousPeriod([...rows, rows[1]], "2024-03-02", 3), []);
});

test("F202 previous view period requires full tracking, other metrics are independent", () => {
  const rows = [{ date:"2024-02-28", views:5, messages:3 },{ date:"2024-02-29", views:0, messages:2 }];
  assert.equal(comparableTotal(rows, "views", "2024-02-28"), 5);
  assert.equal(comparableTotal(rows, "views", "2024-02-29"), undefined);
  assert.equal(comparableTotal(rows, "views", null), undefined);
  assert.equal(comparableTotal(rows, "messages", null), 5);
  assert.equal(comparableTotal([{ ...rows[0], messages:-1 }], "messages"), undefined);
});

test("F203 F205 F327 F329 accept confirmed zero counts and reject invalid counts", () => {
  assert.ok(validCount(0));
  for (const input of [null, "0", -1, 1.3, Infinity, NaN]) assert.equal(validCount(input), false);
  assert.equal(ratio(-1, 3, true), "—");
  assert.equal(ratio(1.4, 10, true), "—");
  assert.equal(dailyComparison(1.5, 2), "—");
});

test("F204 rejects ambiguous cost values and duplicate categories", () => {
  const row = { keyword:"premium", cost:"1.00", count:1 };
  const costs = { period:"2.00", period_count:2, period_by_keyword:[row, { ...row, keyword:" premium " }] };
  assert.equal(periodBreakdown(costs), undefined);
  assert.equal(periodBreakdown({ ...costs, period:"1.001", period_count:1, period_by_keyword:[row] }), undefined);
});

test("F199 pagination keeps two distinct refunds with the same row id across ledgers", async t => {
  const sale = { id:"1", kind:"business" as const, cost:"100.00", transaction_id:"p1", paid_at:"2026-12-10" };
  const refund = { ...sale, original_transaction_id:"p1", transaction_id:"r", cost:"20", refund_id:"r1" };
  const pages = [[sale, refund], [refund, { ...refund, refund_id:"r2" }, { ...sale, kind:"user" }]];
  t.mock.method(globalThis, "fetch", async (url: string) => Response.json({
    data: { items: pages[Number(url.split("=")[1]) - 1], meta: { last_page: 2 } },
  }));
  const rows = await accountPages("/api/my/costs", new AbortController().signal, expenseRowKey);
  assert.equal(rows.length, 4);
  assert.deepEqual(expenseReport(rows,"p1","","").totals,
    { count:4, business:"60.00", user:"100.00", refunded:"40.00", total:"160.00" });
  assert.throws(() => expenseReport([{ ...sale, cost:"90071992547409.92" }],"","",""));
});

test("F202 rolling 365-day comparison includes Feb 29 and excludes incomplete periods and zero bases", () => {
  const rows = Array.from({ length:365 }, (_, day) => ({
    date:new Date(Date.UTC(2024,0,2+day)).toISOString().slice(0,10), views:1,
  }));
  const prior = previousPeriod(rows, "2025-01-01", 365);
  assert.equal(prior[0].date, "2024-01-02");
  assert.equal(prior.at(-1)?.date, "2024-12-31");
  assert.equal(periodChange(730, comparableTotal(prior, "views", "2024-01-02")), "+100%");
  const incomplete = previousPeriod(rows.filter(row => row.date !== "2024-02-29"), "2025-01-01", 365);
  assert.equal(periodChange(730, comparableTotal(incomplete, "views", "2024-01-02")), "");
  assert.equal(periodChange(730, comparableTotal(prior, "views", "2024-01-03")), "");
  assert.equal(periodChange(100, 0), "");
  assert.equal(periodChange(0, 20), "-100%");
});

test("F203 F205 F326 distinguish calls, active days and response times from missing or invalid values", () => {
  assert.equal(ratio(0, 20, true), "0%");
  assert.equal(ratio(2, 0, true), "—");
  assert.equal(dailyComparison(80, 8, undefined, 10), "10");
  assert.equal(dailyComparison(80, 8, 0, 10), "10");
  assert.equal(dailyComparison(80, 8, 5, 7), "—");
  assert.equal(medianDuration(0), "0 san");
  assert.equal(medianDuration(90), "1 dəq 30 san");
  assert.equal(medianDuration(-2), undefined);
});

test("F204 accepts a confirmed empty period and checks exact cents including refunds", () => {
  assert.deepEqual(periodBreakdown({ period:"0", period_count:0, period_by_keyword:[] }), []);
  const rows = [{keyword:"vip",count:1,cost:"1.10"},{keyword:"premium",count:1,cost:"-0.09"}];
  assert.deepEqual(periodBreakdown({period:"1.01",period_count:2,period_by_keyword:rows}),rows);
  assert.equal(periodBreakdown({period:"1.01",period_count:2,period_by_keyword:[rows[0], {...rows[1],keyword:" VIP "}]}),undefined);
});

test("F327 includes only known levels for the selected period and retains a measured zero", () => {
  assert.deepEqual(levelInquiries({ vip:0, invalid:10, premium:3, simple:1 }), [
    { level:"simple",count:1 }, { level:"premium",count:3 }, { level:"vip",count:0 },
  ]);
  assert.deepEqual(levelInquiries({ vip:-1, premium:0.5 }), []);
  assert.deepEqual(levelInquiries(), []);
});

test("F199 complete ledger net subtotals must match the server to the cent", async () => {
  const { reconciledTotals } = await import("./report-values");
  const costs = { user:"20", business:"40.00", total:"60", count:3 };
  assert.ok(reconciledTotals(costs,{ ...costs, total:"60.00" }));
  assert.ok(!reconciledTotals(costs,{ ...costs, user:"19.99", business:"40.01" }));
  assert.ok(!reconciledTotals({ ...costs, user:"20.001" }));
  assert.ok(!reconciledTotals({ ...costs,total:"100" }));
});

test("F202 rejects invalid tracking dates and partially tracked unsorted histories", () => {
  const rows = [{date:"2026-03-02", views:1}, {date:"2026-03-01", views:1}];
  assert.equal(comparableTotal(rows,"views","2026-03-02"),undefined);
  assert.equal(comparableTotal(rows,"views","2026-02-29"),undefined);
  assert.equal(costDate("2026-02-29T23:00:00Z"),"");
  assert.equal(costDate("29.02.2024 19:00"),"2024-02-29");
});
