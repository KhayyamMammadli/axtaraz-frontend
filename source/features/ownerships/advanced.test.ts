import assert from "node:assert/strict";
import { test } from "node:test";
import { initialDelivery, nextRun, reportPeriod, perHundred, peerRate, distribution } from "./advanced-analysis";
import { exampleFile, preview, sheetKeys, parseFile, transfers, unsent } from "./advanced-bridge";
import { emptyShop, exampleProducts, pay, refund, quantity } from "./shop-trial";
import { emptyTrial } from "./reservation-trial";
import { exampleRequests } from "./owner-workspace";

test("counts visits once and uses a weighted rate for at least five valid peers", () => {
  const peers = Array.from({ length: 4 }, () => ({ visits: 10, contacts: 2 }));
  assert.equal(perHundred({ visits: 250, contacts: 25 }), 10);
  assert.equal(perHundred({ visits: 0, contacts: 0 }), undefined);
  assert.equal(peerRate([...peers, { visits: 10, contacts: 12 }]), undefined);
  assert.equal(peerRate([...peers, { visits: 60, contacts: 2 }]), 10);
});

test("price comparison rejects a small sample and uses the median in integer qəpik", () => {
  assert.equal(distribution([0, 1, 2, 3, 4, -7, 0.1]), undefined);
  assert.deepEqual(distribution([7, 6, 2, 1, 999]), { count: 5, low: 1, median: 6, high: 999 });
  assert.equal(distribution([1, 2, 3, 4, 5, 6])?.median, 4);
});

test("schedule uses Baku time and advances after the exact time, including New Year", () => {
  const daily = { ...initialDelivery, frequency: "day" as const, time: "00:15" };
  const at = Date.parse("2026-12-31T20:15:00Z");
  assert.equal(nextRun(daily, at - 1), at);
  assert.equal(nextRun(daily, at), at + 86400000);
  assert.equal(nextRun({ ...daily, enabled: false }, at), undefined);
  assert.equal(nextRun({ ...daily, time: "25:90" }, at), undefined);
  const monthly = { ...daily, frequency: "month" as const };
  assert.equal(nextRun(monthly, at), Date.parse("2027-01-31T20:15:00Z"));
  const period = reportPeriod(monthly, Date.parse("2024-02-29T20:15:00Z"), []);
  assert.equal(period.from, "2024-02-01");
  assert.equal(period.end, "2024-02-29");
});

test("weekly report includes the preceding Monday through Sunday, only for the selected source", () => {
  const now = Date.parse("2026-05-04T05:00:00Z");
  const settings = { ...initialDelivery, source: "products" as const };
  assert.equal(nextRun(settings, now), Date.parse("2026-05-11T05:00:00Z"));
  const line = { label: "M-1", status: "Ödənildi", name: "Məhsul", date: "2026-05-03", amount: 1500 };
  const period = reportPeriod(settings, now, [line, { ...line, date: "2026-05-04" },
    { ...line, date: "2026-04-27", amount: -200 }, { ...line, label: "X-3" }]);
  assert.equal(period.from, "2026-04-27");
  assert.equal(period.end, "2026-05-03");
  assert.equal(period.revenue, 1300);
});

test("custom fields require exact approval and do not duplicate existing products", () => {
  const fields = { sku: "sku", price: "amount", title: "name", stock: "qty", approval: "ok" };
  const rows = parseFile('[{"sku":"abc","amount":"1,20","name":"A","qty":2,"ok":true},{"sku":"x","ok":false}]');
  const imported = preview(rows, fields, "true", [], "add")!;
  assert.deepEqual(imported.products, [{ sku: "ABC", price: 120, title: "A", stock: 2 }]);
  assert.equal(preview(rows, fields, "true", imported.products, "add")!.count, 0);
  assert.equal(preview(rows, { ...fields, stock: "amount" }, "true", [], "add"), undefined);
  assert.equal(preview(rows, fields, "", [], "add"), undefined);
  assert.equal(preview([...rows, ...rows], fields, "true", [], "add")!.count, 0);
  assert.equal(preview(exampleFile, sheetKeys, "TƏSDİQ", [], "add")!.count, 2);
});

test("unknown, unapproved or invalid quantities cannot change an unrelated product", () => {
  const input = [{ kod: "A101", say: 0, status: "ok" }, { kod: "A102", say: -1, status: "ok" },
    { kod: "A103", say: 7, status: "draft" }, { kod: "X", say: 1, status: "ok" }];
  const updated = preview(input, sheetKeys, "ok", exampleProducts, "stock")!;
  assert.equal(updated.count, 1);
  assert.deepEqual(updated.products.map(row => row.stock), [0, 12, 3]);
  assert.equal(preview(input, sheetKeys, "ok", updated.products, "stock")!.count, 0);
  assert.equal(exampleProducts[0].stock, 8);
});

test("invalid or nested imports are rejected before any updates", () => {
  for (const text of ["", "{}", "[]", "[null]", '[{"a":{"x":1}}]', JSON.stringify(Array(501).fill({ id: 1 }))])
    assert.throws(() => parseFile(text));
});

test("retrying an existing transfer only queues a new refund and keeps customer details out", () => {
  const paid = pay(quantity({ ...emptyShop, products: exampleProducts }, "A101", 2), 1);
  const inquiries = exampleRequests(1);
  const events = transfers(paid, emptyTrial, inquiries);
  assert.equal(unsent([...events, ...events], []).length, 4);
  assert.ok(!JSON.stringify(events).includes(inquiries[0].text));
  assert.ok(!JSON.stringify(events).includes(inquiries[0].person));
  assert.deepEqual(unsent(events, events), []);
  const next = transfers(refund(paid, 1, 2), emptyTrial, inquiries);
  assert.deepEqual(unsent(next, events).map(row => row.id), ["R-1"]);
});

test("JSON data import enforces the file size, finite numbers and nonempty rows", () => {
  assert.throws(() => parseFile('[{"say":1e400}]'));
  assert.throws(() => parseFile('[{}]'));
  assert.throws(() => parseFile(" ".repeat(1024 * 1024) + '[{"say":0}]'));
  assert.deepEqual(parseFile('[{"say":0,"ok":false}]'), [{ say: 0, ok: false }]);
});
