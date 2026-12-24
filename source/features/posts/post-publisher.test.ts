import assert from "node:assert/strict";
import test from "node:test";
import type { Picture } from "./article-editor";
import { confirmPostPublisher, uploadPostPictures } from "./post-publisher";

test("F063 a changed publisher, closed business and network failure stop publication", async t => {
  let data = { id: 3, status: "active" };
  const request = t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    assert.equal(init.cache, "no-store");
    assert.equal(url, "/api/my/ownerships/3");
    if (data.status === "offline") throw new Error();
    return Response.json({ success: true, data });
  });
  assert.equal(await confirmPostPublisher(-1), false);
  assert.equal(await confirmPostPublisher(3), true);
  data = { id: 2, status: "active" };
  assert.equal(await confirmPostPublisher(3), false);
  data = { id: 3, status: "pending" };
  assert.equal(await confirmPostPublisher(3), false);
  data.status = "offline";
  assert.equal(await confirmPostPublisher(3), false);
  assert.equal(request.mock.callCount(), 4);
});

function picture(id: string): Picture {
  const name = id + ".jpg";
  return { id, file: new File(["photo"], name, { type: "image/jpeg" }), name, url: "blob:" + id };
}

test("a blog retry reuses only the current upload trace and keeps the picture order", async t => {
  const uploads: Picture[] = [];
  const request = t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    assert.equal(url, "/api/uploads/traces/current/files");
    const file = (init.body as FormData).get("filex") as File;
    return Response.json({ success: true, data: { file_name: file.name } });
  });
  const names = await uploadPostPictures({
    traceId: "current",
    signal: new AbortController().signal,
    pictures: [
      { ...picture("cover"), uploadedTrace: "old", uploadedName: "expired.jpg" },
      { ...picture("inline"), uploadedTrace: "current", uploadedName: "cached.jpg" },
      picture("gallery"),
    ],
    progress() {},
    remember: item => uploads.push(item),
  });
  assert.deepEqual(names, ["cover.jpg", "cached.jpg", "gallery.jpg"]);
  assert.deepEqual(uploads.map(item => item.uploadedTrace), ["current", "current"]);
  assert.equal(request.mock.callCount(), 2);
});

test("an account change during an upload discards late replies and stops further uploads", async t => {
  const controller = new AbortController();
  const request = t.mock.method(globalThis, "fetch", async () => {
    controller.abort();
    return Response.json({ success: true, data: { file_name: "late.jpg" } });
  });
  await assert.rejects(uploadPostPictures({
    traceId: "current", signal: controller.signal, pictures: [picture("cover"), picture("second")],
    progress() {},
    remember() { assert.fail("A cancelled upload must not enter the cache"); },
  }), { name: "AbortError" });
  assert.equal(await confirmPostPublisher(3, controller.signal), false);
  assert.equal(request.mock.callCount(), 1);
});
