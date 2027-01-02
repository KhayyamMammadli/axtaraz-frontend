import assert from "node:assert/strict";
import { test } from "node:test";
import { promotionDays, promotionEstimate, selectedServices, toggleService, type Promotion } from "./promotion-tariffs";

const services = ["urgent", "vip", "premium", "bump"] as const;
const rates = services.map((type, index) => ({
  type, title: type, supports_bundle: true, bonus_per_day: [0, 1, 2, 0][index],
  options: promotionDays.map(days => {
    const amount = [300, 400, 800, 200][index];
    return { days, id: 100 * (index + 1) + days, amount, amount_azn: (amount / 100).toFixed(2), notice: null };
  }),
}));

function permutations(types: readonly Promotion[]): Promotion[][] {
  return types.length ? types.flatMap(type =>
    permutations(types.filter(other => other !== type)).map(rest => [type, ...rest])) : [[]];
}

test("all selection orders give the same items and price, including VIP covered by Premium", () => {
  for (const days of promotionDays) {
    for (let mask = 1; mask < 16; mask++) {
      const types = services.filter((_, index) => mask & (1 << index));
      const billed = types.filter(type => type !== "vip" || !types.includes("premium"));
      for (const order of permutations(types)) {
        const selection = order.reduce<Promotion[]>(toggleService, []);
        assert.deepEqual(selection, billed);
        assert.deepEqual(promotionEstimate(rates, selection, days), promotionEstimate(rates, billed, days));
      }
    }
  }
  const choice: Promotion[] = ["bump", "urgent", "premium"];
  assert.equal(promotionEstimate(rates, choice, 7).total, 11.67);
  assert.equal(promotionEstimate(rates, choice, 7, 17).total, 9.68);
  assert.equal(promotionEstimate(rates, ["vip", "bump"], 7).total, 5.33);
});

test("preserves legacy selections and never partially prices an unavailable basket", () => {
  assert.deepEqual(selectedServices("urgent"), ["urgent"]);
  assert.deepEqual(selectedServices(["premium", "vip"]), []);
  assert.deepEqual(toggleService(["urgent", "bump"], "urgent"), ["bump"]);
  assert.equal(promotionEstimate(rates, [], 1).ready, false);
  assert.equal(promotionEstimate(rates.slice(1), ["urgent", "vip"], 3).ready, false);
  assert.equal(promotionEstimate(rates, ["urgent", "urgent"], 3).ready, false);
});

test("an older API permits a single tariff only and never charges part of a saved basket", () => {
  const old = rates.map(row => ({ ...row, supports_bundle: undefined }));
  assert.equal(promotionEstimate(old, ["vip"], 7).ready, true);
  assert.equal(promotionEstimate(old, ["urgent", "vip"], 7).ready, false);
  assert.equal(promotionEstimate(rates, ["urgent", "vip"], 7).ready, true);
});
