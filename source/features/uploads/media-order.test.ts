import assert from "node:assert/strict";
import { test } from "node:test";
import { afterPhotoRemoval, mediaOrder, mediaSlots } from "./media-order";

test("video follows the cover by default, including when selected before any photo", () => {
  assert.deepEqual(mediaSlots([], {}), [null]);
  assert.deepEqual(mediaSlots(["a"], {}), ["a", null]);
  assert.deepEqual(mediaSlots(["a", "b"], {}), ["a", null, "b"]);
  assert.deepEqual(mediaSlots(["a", "b"]), ["a", "b"]);
});

test("video can be first without losing the fallback photo or changing the photo order", () => {
  for (let count = 1; count <= 40; count++) {
    const photos = Array.from({ length: count }, (_, i) => String(i));
    for (let i = 0; i <= count; i++) {
      const slots: (string | null)[] = [...photos];
      slots.splice(i, 0, null);
      const result = mediaOrder(slots);
      assert.deepEqual(result.photos, photos);
      const actual = mediaSlots(result.photos, result);
      assert.equal(actual[i === 0 ? 1 : 0], photos[0]);
      assert.equal(actual.indexOf(null), i);
      assert.equal(actual.length, count + 1);
    }
  }
});

test("the same media order works after deleting a photo or rotating the cover", () => {
  const order = mediaOrder(["a", "b", null, "c"]);
  assert.deepEqual(mediaSlots(["rotated", "b", "c"], order), ["rotated", "b", null, "c"]);
  const remaining = mediaOrder(["b", null, "c"]);
  assert.deepEqual(mediaSlots(remaining.photos, remaining), ["b", null, "c"]);
  assert.deepEqual(mediaSlots(["a", "b"], { position: 12 }), ["a", "b", null]);
});

test("a video can lead a single photo, removing the cover never silently opts in", () => {
  assert.deepEqual(mediaSlots(["a"], { position: 0 }), [null, "a"]);
  assert.equal(afterPhotoRemoval(1, 0), 1);
  assert.equal(afterPhotoRemoval(undefined, 0), 1);
  assert.equal(afterPhotoRemoval(2, 0), 1);
  assert.equal(afterPhotoRemoval(0, 1), 0);
});
