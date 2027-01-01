import assert from "node:assert/strict";
import { test } from "node:test";
import { photoWarnings, qualityWarning } from "./photo-check";

const sample = (shade: number) => new Uint8ClampedArray(160 * 160 * 4).fill(shade);

test("small files, near black, overexposure and unclear detail trigger advice", () => {
  assert.match(qualityWarning(320, 240, sample(110))!, /320 × 240/);
  assert.match(qualityWarning(960, 720, sample(5))!, /qaranlıq/);
  assert.match(qualityWarning(960, 720, sample(249))!, /işıqlı/);
  assert.match(qualityWarning(960, 720, sample(110))!, /aydın/);
});

test("a product against a light background with sharp edges is not blurry", () => {
  const pixels = sample(248);
  pixels.fill(65, 5000, 28000);
  assert.equal(qualityWarning(640, 480, pixels), undefined);
});

test("warning follows the second copy when moving, removing or replacing photos", () => {
  const a = {identity:'a'}, b = {identity:'b',warning:'Kiçik'};
  assert.deepEqual(photoWarnings([a, undefined, b, a]), [undefined, undefined, 'Kiçik', 'Bu şəkil təkrarlanır']);
  assert.deepEqual(photoWarnings([a, a, b]), [undefined, 'Bu şəkil təkrarlanır', 'Kiçik']);
  assert.deepEqual(photoWarnings([a, b]), [undefined, 'Kiçik']);
  assert.deepEqual(photoWarnings([a, {identity:'c'}]), [undefined, undefined]);
  assert.equal(photoWarnings(Array(40).fill(a)).filter(Boolean).length,39);
});
