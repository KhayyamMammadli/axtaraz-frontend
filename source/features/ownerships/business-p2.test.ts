import { test } from "node:test";
import assert from "node:assert/strict";
import { bookingHours, businessSchedule } from "./business-schedule";
import { addSlot, emptyTrial, examples, reserve, transition } from "./reservation-trial";
import { emptyShop, exampleProducts, pay, quantity, refund, reportRows, reviewImport, salesSummary } from "./shop-trial";
import { blankTrialFields, restoreFields } from "./package-trial-form";

const now = Date.parse("2026-05-03T06:00:00Z");
const date = "2026-05-04";
const business = { work_days: ["1"], work_schedule: { days: { 1: ["09:00-12:00", "13:00-18:00"] } } };
const visit = (time: string, minutes: number) => ({ date, time, minutes });

test("P2 · breaks, shift boundaries and closed weekdays apply to the entire booking", () => {
  assert.equal(bookingHours(business, visit("11:30", 30)).issue, "");
  assert.ok(bookingHours(business, visit("11:30", 31)).issue);
  assert.ok(bookingHours(business, visit("17:30", 60)).issue);
  assert.ok(bookingHours(business, { ...visit("10:00", 30), date: "2026-05-05" }).issue);
  assert.equal(bookingHours({}, visit("10:00", 30)).issue, "");
  assert.equal(bookingHours({ work_schedule: { days: { 1: ["10:00–11:00", "11:00–12:00"] } } }, visit("10:00", 120)).issue, "");
});

test("P2 · holiday supersedes overnight hours on both sides of midnight", () => {
  const days = { 7: ["20:00-02:00"], 1: [] };
  const closed = { work_schedule: { days, exceptions: { [date]: [] } } };
  const late = { date: "2026-05-03", time: "23:30", minutes: 60 };
  assert.equal(bookingHours({ work_schedule: { days } }, visit("01:00", 60)).issue, "");
  assert.ok(bookingHours(closed, late).issue);
  assert.ok(bookingHours(closed, visit("01:00", 60)).issue);
  assert.equal(businessSchedule(closed, new Date("2026-05-04T01:00:00+04:00"))?.open, false);
  assert.equal(bookingHours({ work_schedule: { days, exceptions: { [date]: ["10:00-11:00"] } } }, visit("10:00", 60)).issue, "");
});

test("P2 · recheck hours at booking, retrying a request never uses a coupon twice", () => {
  const state = examples(now);
  const input = { slot: 2, name: "Sınaq", code: "YENI20", count: 2, requestId: "test-1" };
  const closed = { work_schedule: { exceptions: { [date]: [] } } };
  assert.equal(typeof addSlot(emptyTrial, state.slots[1], now, closed), "string");
  assert.equal(typeof reserve(state, input, now, closed), "string");
  const booked = reserve(state, input, now, business);
  if (typeof booked === "string") assert.fail(booked);
  assert.equal(reserve(booked, input, now, business), booked);
  assert.equal(booked.orders[0].total, 8000);
  assert.ok(examples(now, closed).slots.every(slot => slot.date !== date));
});

test("P2 · services, sales and refunds use distinct dates and branches without exposing customer names", () => {
  const trial = examples(now);
  trial.slots[0].branch = "Bakı";
  const booked = reserve(trial, { name: "Private", slot: 1, count: 1, code: "" }, now);
  if (typeof booked === "string") assert.fail(booked);
  const done = transition(transition(booked, 1, "accepted", now), 1, "done", now);
  const paid = pay(quantity({ ...emptyShop, products: exampleProducts }, "A101", 2), now, "Gəncə");
  const rows = reportRows(done, refund(paid, 1, now + 86400000));
  assert.equal(salesSummary(rows.filter(r => r.date === date)).net, -3600);
  assert.equal(salesSummary(rows.filter(r => r.branch === "Bakı")).net, 2500);
  assert.deepEqual(salesSummary(rows), { services: 2500, products: 3600, refunds: 3600, returned: 1, cancelled: 0, sales: 2, net: 2500 });
  assert.ok(!JSON.stringify(rows).includes("Private"));
});

test("P2 · a repeated SKU cannot bypass stock and incomplete Excel rows can be corrected", () => {
  const shop = quantity({ ...emptyShop, products: exampleProducts }, "A101", 5);
  const invalid = { ...shop, cart: [...shop.cart, ...shop.cart] };
  assert.equal(pay(invalid, now), invalid);
  assert.ok(reviewImport([{ line: 1, cells: ["missing"] }], [])[0].errors.length);
});

test("P2 · legacy domains are discarded without losing the Axtar.az name or other draft fields", () => {
  const draft = blankTrialFields();
  draft.data.subdomain = "dilkursu";
  draft.schedule.exceptions = { [date]: [] };
  const restored = restoreFields({ ...draft, data: { ...draft.data, customDomain: "example.az" } });
  assert.equal(restored?.data.subdomain, "dilkursu");
  assert.ok(restored && !("customDomain" in restored.data));
  assert.deepEqual(restored?.schedule.exceptions, draft.schedule.exceptions);
});
