import assert from "node:assert/strict";
import { test } from "node:test";
import { toVideo } from "./api";

const url = "https://example.org/full.mp4";
const preview_url = "https://example.org/preview.mp4";

test("only a video selected as cover may play on the card", () => {
  for (const autoplay of [false, true, undefined]) {
    const video = toVideo({ url, preview_url, autoplay });
    assert.equal(video?.autoplay, autoplay === true);
    assert.equal(video?.position, autoplay ? 0 : 1);
    assert.equal(video?.previewUrl, preview_url);
    assert.equal(video?.url, url);
  }
});

test("a full video alone is available inside the ad and never plays automatically on a card", () => {
  for (const preview_url of [undefined, url, "invalid"]) {
    const video = toVideo({ url, preview_url, autoplay: true });
    assert.equal(video?.autoplay, false);
    assert.equal(video?.url, url);
  }
  assert.equal(toVideo({}), undefined);
});

test("an explicit gallery position takes precedence over legacy playback flags", () => {
  assert.equal(toVideo({ url, preview_url, position: 0, autoplay: false })?.autoplay, true);
  assert.equal(toVideo({ url, preview_url, position: 2, autoplay: true })?.autoplay, false);
});
