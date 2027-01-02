import assert from "node:assert/strict";
import { test } from "node:test";
import { addView, readViews, viewedLifetime, viewState, writeViews } from "./viewed-listings";

const at = 1_800_000_000_000;
const item = { id: "57", priceAmount: 430 };

test("a reload and another visit do not extend the 24 hours since first opening", () => {
  const day = 86_400_000;
  assert.equal(viewedLifetime, day);
  const stored = writeViews(addView(new Map(), item, at));
  const revisited = addView(readViews(stored, at + day - 1), item, at + day - 1);
  assert.equal(viewState(revisited, item), "seen");
  assert.equal(viewState(revisited, { ...item, id: "58" }), undefined);
  assert.equal(readViews(writeViews(revisited), at + day).size, 0);
  assert.equal(addView(revisited, item, at + day).get(item.id)?.at, at + day);
});

test("a cheaper offer resurfaces until opened at the new price, without extending its lifetime", () => {
  const seen = addView(new Map(), item, at);
  const cheaper = { ...item, priceAmount: 344 };
  assert.equal(viewState(seen, cheaper), "reduced");
  assert.equal(viewState(seen, { ...cheaper, adType: "lost" }), "seen");
  assert.equal(viewState(seen, { ...cheaper, adType: "wanted" }), "seen");
  assert.equal(viewState(seen, { ...cheaper, categoryId: "165" }), "seen");
  assert.equal(viewState(seen, { ...item, priceAmount: 450 }), "seen");
  const again = addView(seen, cheaper, at + 60_000);
  assert.equal(again.get(item.id)?.at, at);
  assert.equal(viewState(again, cheaper), "seen");
});

test("a listing without a price remains visible as seen and invalid records are discarded", () => {
  for (const raw of [null, "broken", "{}", JSON.stringify([[], [null, at], ["9", at + 1], ["7", 0], ["1", "1"]])]) {
    assert.equal(readViews(raw, at).size, 0);
  }
  const rows = readViews(writeViews(addView(new Map(), { id: item.id }, at)), at);
  assert.equal(viewState(rows, item), "seen");
  assert.equal(viewState(rows, { ...item, priceDropAt: at + 1 }), "reduced");
});
