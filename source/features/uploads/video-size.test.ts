import assert from "node:assert/strict";
import { test } from "node:test";
import { checkVideoFile, maxVideoBytes } from "./upload-video";

test("video size notice explains the actual size and rounds without contradicting the limit", () => {
  const check = (size: number) => checkVideoFile({ name: "elan.mp4", type: "video/mp4", size } as File);
  assert.equal(check(maxVideoBytes), null);
  assert.equal(check(maxVideoBytes + 1), "Video 100 MB-dan böyükdür. 100 MB-a qədər video seçin.");
  assert.equal(check(135 * 1024 * 1024), "Video 135 MB-dır. 100 MB-a qədər video seçin.");
  assert.match(check(105.5 * 1024 * 1024)!, /105,5 MB/);
});

test("the upload service requires a supported file extension even with a video MIME type", () => {
  for (const ext of ["MP4", "mov", "m4v", "webm", "3gp", "3gpp"]) {
    assert.equal(checkVideoFile(new File(["x"], "a." + ext)), null);
  }
  for (const name of ["a.mkv", "video", "a.mp4.avi"]) {
    assert.match(checkVideoFile(new File(["x"], name, { type: "video/mp4" }))!, /MP4/);
  }
});
