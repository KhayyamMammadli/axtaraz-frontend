import assert from "node:assert/strict";
import { test } from "node:test";
import { getLocalSampleDetail } from "./local-samples";
import { trialPrice, trialSlug } from "./sample-discount";
import { savedTimes, newDeals } from "@/features/favorites/price-alerts";
import { highlightGroups } from "./result-highlights";

test("a local favorite gets a notice only after a verified drop, without changing the catalog", () => {
  const item = getLocalSampleDetail(trialSlug)!;
  const other = getLocalSampleDetail("sample-65-1")!;
  const at = Date.UTC(2026, 11, 20);
  const saved = savedTimes([item.id, 200], {}, at - 5000);
  const updated = trialPrice(item, at, at);
  assert.equal(item.priceAmount, 430);
  assert.equal(updated.priceAmount, 344);
  assert.equal(updated.discountPercent, 20);
  assert.equal(updated.savings, "86 ₼");
  assert.deepEqual(newDeals([item], saved, at), []);
  assert.deepEqual(newDeals([updated], saved, at), [updated]);
  assert.deepEqual(highlightGroups([updated, updated, other], at).groups.sale, [updated]);
  const removed = savedTimes([200], saved, at + 1000);
  assert.deepEqual(newDeals([updated], removed, at + 1000), []);
  assert.deepEqual(newDeals([updated], savedTimes([item.id], removed, at + 2000), at + 3000), []);
  assert.equal(trialPrice(other, at, at), other);
  assert.equal(trialPrice(item, at, at - 1), item);
  assert.equal(trialPrice(item, at, at + 7 * 86400000), item);
});
