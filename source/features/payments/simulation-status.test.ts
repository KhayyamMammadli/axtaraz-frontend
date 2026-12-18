import assert from "node:assert/strict";
import { test } from "node:test";
import type { PaymentTransaction } from "./api";
import { paymentEvent, simulationState } from "./simulation-status";

const id = "TX1234567890";
const payment: PaymentTransaction = {
  transaction_id: id, status: "pending", purpose: "announcement_service", keyword: "vip",
  days: 3, amount: 500, amount_azn: "5.00", currency: "AZN", service_title: "VIP", item_title: "Dinamik",
  paid_at: null, return_url: "/", reference: null, payment_direction: "PashaPay", starts_at: null, ends_at: "2026-06-04T12:00Z",
};

test("F358 only a matching pending transaction can start a simulation", () => {
  assert.equal(simulationState(id, payment), "pending");
  assert.throws(() => simulationState("DIFFERENT123", payment));
  assert.throws(() => simulationState(id, {...payment, status:"unrecognized"}));
});
test("F359 a terminal transaction cannot be paid again", () => {
  for (const status of ["cancelled", "paid", "expired", "failed"]) {
    assert.equal(simulationState(id, {...payment, status}), "closed");
  }
});
test("F359 event-specific dates and reasons take precedence, service dates are ignored", () => {
  const cancelled = {...payment, status:"cancelled", cancelled_at:"2026-12-15T20:15Z", status_reason:"  İstifadəçi ləğv etdi.  "};
  const event = paymentEvent({...cancelled, status_changed_at:"2026-12-10T09:00Z"});
  assert.match(event!.time!, /16\.12\.2026.*00:15/);
  assert.equal(event!.reason,"İstifadəçi ləğv etdi.");
  assert.equal(paymentEvent({...payment, status:"expired"})?.time, undefined);
  assert.equal(paymentEvent({...payment, status:"failed", failed_at:"2026-02-30 01:00:00"})?.time, undefined);
  assert.equal(paymentEvent({...payment, status:"paid", paid_at:"30.11.2026 14:00"})?.time, "30.11.2026 14:00");
  assert.equal(paymentEvent({...payment, status:"expired", status_changed_at:"2026-02-28 17:10:00"})?.time, "28.02.2026, 17:10");
  assert.equal(paymentEvent(payment), null);
});
