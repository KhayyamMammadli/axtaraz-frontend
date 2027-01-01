import assert from "node:assert/strict";
import { test } from "node:test";
import { listingMediaCount, selectListingPhotos } from "./listing-media";

const photos = Array.from({ length: 41 }, (_, i) => new File([new Uint8Array(3072)], i + ".jpg", { type: "image/jpeg" }));

test("show only the number of selected items, with no remaining quota or empty counters", () => {
  assert.equal(listingMediaCount(0, false), "");
  assert.equal(listingMediaCount(0, true), "1 video");
  assert.equal(listingMediaCount(30, false), "30 şəkil");
  assert.equal(listingMediaCount(39, true), "39 şəkil · 1 video");
  assert.equal(listingMediaCount(40, true), "40 şəkil · 1 video");
});

test("allow 40 photos in one batch or across edits and only flag actual overflow", () => {
  const first40 = photos.slice(0, 40);
  assert.deepEqual(selectListingPhotos(0, first40), { accepted: first40, issues: [], overflow: false });
  assert.deepEqual(selectListingPhotos(0, photos), { accepted: first40, issues: [], overflow: true });
  assert.deepEqual(selectListingPhotos(39, photos.slice(-2)), { accepted: [photos[39]], issues: [], overflow: true });
  assert.deepEqual(selectListingPhotos(40, [photos[40]]), { accepted: [], issues: [], overflow: true });
  assert.deepEqual(selectListingPhotos(39, [photos[40]]), { accepted: [photos[40]], issues: [], overflow: false });
});

test("a rejected file does not take a photo slot", () => {
  const result = selectListingPhotos(39, [new File(["x"], "text.txt", { type: "text/plain" }), photos[0]]);
  assert.equal(result.issues.length, 1);
  assert.deepEqual(result.accepted, [photos[0]]);
  assert.equal(result.overflow, false);
});

test("the listing accepts the same JPG and PNG size range as the trace endpoint", () => {
  const files = [3071, 3072, 10 * 1024 ** 2, 10 * 1024 ** 2 + 1].map(size =>
    ({ name: size + ".png", type: "image/png", size } as File));
  const { accepted, issues } = selectListingPhotos(0, files);
  assert.deepEqual(accepted, files.slice(1, 3));
  assert.equal(issues.length, 2);
});
