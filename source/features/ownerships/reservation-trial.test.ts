import { test } from "node:test";
import assert from "node:assert/strict";
import { addCoupon, addSlot, emptyTrial, examples, quote, remaining, reserve, totals, transition, used, type Trial } from "./reservation-trial";

const now = Date.parse("2026-04-30T20:30:00Z");
const trial = examples(now);
const [meeting, group, table] = trial.slots;
const input = { name: " Aysel ", count: 2, slot: group.id, code: "yeni20" };

function success(result: Trial | string) {
  if (typeof result === "string") assert.fail(result);
  return result;
}

test("Baku dates, past slots, cross-midnight overlaps and adjoining meetings", () => {
  assert.equal(meeting.date, "2026-05-02");
  const add = (props: Partial<typeof meeting>) => addSlot(trial, { ...meeting, ...props }, now);
  assert.equal(typeof add({ date: "2026-05-01", time: "00:30" }), "string");
  assert.equal(typeof add({ date: "2026-06-31" }), "string");
  assert.equal(typeof add({ resource: " NİGAR ", time: "10:10" }), "string");
  assert.equal(success(add({ time: "10:30" })).slots.length, 4);
  assert.equal(success(add({ resource: "Nərmin" })).slots.length, 4);
  const late = success(add({ time: "23:45" }));
  assert.equal(typeof addSlot(late, { ...meeting, date: "2026-05-03", time: "00:00" }, now), "string");
});

test("a meeting cannot be double booked and a table is reserved as a whole", () => {
  for (const item of [meeting, table]) {
    const one = { ...input, slot: item.id, count: 1, code: "" };
    const reserved = success(reserve(trial, one, now));
    assert.equal(remaining(reserved, item), 0);
    assert.equal(typeof reserve(reserved, one, now), "string");
    const cancelled = transition(reserved, 1, "cancelled", now + 1);
    assert.equal(remaining(cancelled, item), item.capacity);
    assert.equal(transition(cancelled, 1, "accepted", now + 2), cancelled);
  }
});

test("capacity is checked at confirmation and cancellations release only those seats", () => {
  const first = success(reserve(trial, input, now));
  const second = success(reserve(first, { ...input, count: 4 }, now));
  assert.equal(remaining(second, group), 0);
  assert.equal(typeof reserve(second, input, now), "string");
  assert.equal(remaining(transition(second, 1, "cancelled", now), group), 2);
  for (const count of [-2, 0, 1.5, NaN, 7]) assert.equal(typeof reserve(trial, { ...input, count }, now), "string");
  assert.equal(typeof reserve(trial, { ...input, name: "   " }, now), "string");
  assert.equal(typeof reserve(trial, input, now + 86400000 * 3), "string");
});

test("discount usage, duplicate codes, expiry and releasing unused discounts", () => {
  const start = { ...emptyTrial, slots: trial.slots };
  const coupon = { ...trial.coupons[0], limit: 1, expires: "2026-05-01" };
  const offered = success(addCoupon(start, coupon, now));
  assert.equal(typeof addCoupon(offered, { ...coupon, code: "yeni20" }, now), "string");
  assert.equal(typeof addCoupon(start, { ...coupon, percent: 101 }, now), "string");
  assert.equal(typeof quote(offered, input, Date.parse("2026-05-01T20:00Z")), "string");
  assert.deepEqual(quote(offered, input, now), { subtotal: 10000, discount: 2000, total: 8000, code: "YENI20" });
  const first = success(reserve(offered, input, now));
  assert.equal(used(first, coupon.code), 1);
  assert.equal(typeof reserve(first, input, now), "string");
  assert.equal(used(transition(first, 1, "cancelled", now), coupon.code), 0);
});

test("only completed orders count, history is immutable and terminal updates are idempotent", () => {
  const first = success(reserve(trial, input, now));
  assert.equal(transition(first, 1, "done", now), first);
  const confirmed = transition(first, 1, "accepted", now + 1);
  assert.equal(totals(confirmed.orders).revenue, 0);
  const done = transition(confirmed, 1, "done", now + 2);
  assert.equal(done.orders[0].history.length, 3);
  assert.equal(first.orders[0].history.length, 1);
  assert.equal(transition(done, 1, "done", now + 3), done);
  const cancelled = transition(success(reserve(done, input, now + 4)), 2, "cancelled", now + 5);
  assert.deepEqual(totals(cancelled.orders), { revenue: 8000, sales: 1, cancelled: 1 });
});
