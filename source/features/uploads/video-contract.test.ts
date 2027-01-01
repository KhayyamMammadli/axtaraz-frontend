import assert from "node:assert/strict";
import { test } from "node:test";
import { uploadVideo } from "./upload-video";
import { receivedChunk } from "./video-contract";

const id = "284eac71-2872-4dbe-817b-b74bcede7514";
const session = { id, chunk_size: 4, max_size: 10, max_seconds: 180 };
const file = new File(["123456"], "clip.mov", { type: "video/quicktime" });
const options = { signal: new AbortController().signal, onProgress: () => {}, posterTime: 0 };

test("check the server acknowledgement, including the final partial chunk", () => {
  const receipt = { status: "uploading", received_size: 6, received_chunks: 2 };
  assert.equal(receivedChunk(receipt, 2, 6), true);
  assert.equal(receivedChunk(receipt, 1, 6), false);
  assert.equal(receivedChunk(receipt, 2, 8), false);
  assert.equal(receivedChunk({ ...receipt, status: "failed" }, 2, 6), false);
  assert.equal(receivedChunk(null, 2, 6), false);
});

test("fail before the first chunk if the server has a smaller upload limit", async t => {
  t.mock.method(globalThis, "fetch", async () => Response.json({ success: true, data: { ...session, max_size: 5 } }));
  await assert.rejects(uploadVideo(file, options), /ölçüdən böyükdür/);
});

test("retry only the failed part and recover a temporary status failure without a new upload", async t => {
  const sent: string[] = [];
  const requests: string[] = [];
  const original = Object.getOwnPropertyDescriptor(globalThis, "XMLHttpRequest");
  t.after(() => {
    if (original) Object.defineProperty(globalThis, "XMLHttpRequest", original);
    else Reflect.deleteProperty(globalThis, "XMLHttpRequest");
  });
  class ChunkRequest {
    upload = {};
    status = 200;
    response: unknown;
    onload!: () => void;
    onloadend!: () => void;
    open(_method: string, url: string) { requests.push(url); }
    setRequestHeader() {}
    async send(part: Blob) {
      sent.push(await part.text());
      if (sent.length === 1) this.status = 502;
      const n = sent.length - 1;
      this.response = { success: true, data: { status: "uploading", received_chunks: n, received_size: n === 1 ? 4 : 6 } };
      this.onload();
      this.onloadend();
    }
  }
  Object.defineProperty(globalThis, "XMLHttpRequest", { value: ChunkRequest, configurable: true });
  let polls = 0;
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    requests.push(url);
    if (url === "/api/uploads/videos") {
      assert.deepEqual(JSON.parse(String(init.body)), { name: file.name, size: 6, poster_time: 0 });
      return Response.json({ success: true, data: session });
    }
    if (url.endsWith("/complete")) return Response.json({ success: true, data: { id, status: "processing" } });
    if (++polls === 1) return Response.json({}, { status: 503 });
    return Response.json({ success: true, data: { id, status: "ready", duration: 10, poster_url: "poster.jpg" } });
  });
  const video = await uploadVideo(file, options);
  assert.deepEqual(sent, ["1234", "1234", "56"]);
  assert.equal(video.poster_url, "poster.jpg");
  const path = "/api/uploads/videos/" + id;
  assert.deepEqual(requests, ["/api/uploads/videos", path + "/chunks?index=0", path + "/chunks?index=0",
    path + "/chunks?index=1", path + "/complete", path, path]);
});
