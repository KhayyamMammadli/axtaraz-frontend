import assert from "node:assert/strict";
import { test } from "node:test";
import { previewEstimate } from "./use-filter-counts";

test("Count previews keep zero and ignore unavailable, invalid or stale estimates", async () => {
  const controller = new AbortController();
  const { signal } = controller;
  for (const count of [0, 23, -1, NaN, Infinity]) {
    const result = await previewEstimate(async () => count, {}, {}, signal);
    assert.equal(result, Number.isFinite(count) && count >= 0 ? count : undefined);
  }
  assert.equal(await previewEstimate(async () => { throw new Error(); }, {}, {}, signal), undefined);
  const pending = previewEstimate(async () => 77, {}, {}, signal);
  controller.abort();
  assert.equal(await pending, undefined);
  let started = false;
  await previewEstimate(async () => { started = true; return 1; }, {}, {}, signal);
  assert.equal(started, false);
});
