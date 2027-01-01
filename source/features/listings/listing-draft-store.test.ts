import { test } from "node:test";
import assert from "node:assert/strict";
import { draftExpiry, draftMedia, recoverMedia } from "./listing-draft-store";

test("draft retention is seven days for guests and thirty for an account", () => {
  const now = Date.UTC(2026, 6, 1);
  assert.equal(draftExpiry(true, now), Date.UTC(2026, 6, 8));
  assert.equal(draftExpiry(false, now), Date.UTC(2026, 6, 31));
});

test("ordered photos, mute choice, front video and separate cover survive without upload credentials", async () => {
  const first = new File(["first"], "a.jpg", { type: "image/jpeg" });
  const second = new File(["second"], "b.jpg", { type: "image/jpeg" });
  const movie = new File(["silent"], "video.mp4", { type: "video/mp4" });
  const original = new File(["audio"], "audio.mp4", { type: "video/mp4" });
  const stored = draftMedia([second, first].map((file, i) => ({
    id: String(i), url: "blob:old-photo", name: file.name, file, uploadedName: "server-name", uploadedTrace: "secret",
  })), {
    position: 0, video: null, busy: false, removed: false,
    pending: { file: movie, url: "blob:old-clip", duration: 5, original, hasAudio: false },
    frame: { file: first, url: "blob:old-frame", time: 2.34 },
  });
  assert.doesNotMatch(JSON.stringify(stored), /blob:|server-name|secret/);
  const { pictures, video } = recoverMedia(stored);
  try {
    assert.deepEqual(pictures.map(photo => photo.name), ["b.jpg", "a.jpg"]);
    assert.equal(video.position, 0);
    assert.equal(await video.pending?.file.text(), "silent");
    assert.equal(await video.pending?.original?.text(), "audio");
    assert.equal(video.frame?.time, 2.34);
    assert.equal(await video.frame?.file?.text(), "first");
    assert.notEqual(video.pending?.url, "blob:old-clip");
  } finally {
    for (const url of [...pictures.map(photo => photo.url), video.pending?.url, video.frame?.url]) {
      if (url) URL.revokeObjectURL(url);
    }
  }
});

test("a completed upload awaiting publication recovers the local source, never the old server key", () => {
  const file = new File(["movie"], "ad.mp4", { type: "video/mp4" });
  const media = draftMedia([], {
    video: { id: "upload-id", status: "ready", url: "temporary" },
    draftSource: { file, duration: 3 }, position: 1, removed: false, busy: false,
  });
  assert.doesNotMatch(JSON.stringify(media), /upload-id|temporary/);
  const { video } = recoverMedia(media);
  assert.equal(video.video, null);
  assert.equal(video.pending?.file, file);
  if (video.pending) URL.revokeObjectURL(video.pending.url);
});
