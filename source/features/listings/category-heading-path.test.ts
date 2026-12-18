import assert from "node:assert/strict";
import { test } from "node:test";
import { categoryHeadingPath } from "./category-heading-path";

test("a catalog timeout preserves the heading and parent, but never stale results or a removed category", async () => {
  const child = { id: 111, title: "Geyim və ayaqqabılar", count: 3, children: [] };
  const tree = [{ id: 6, title: "Şəxsi əşyalar", count: 6, children: [child] }];
  let time = 0;
  let data: typeof tree | null = null;
  const resolve = categoryHeadingPath(async () => {
    if (!data) throw new Error("timeout");
    return data;
  }, () => time);
  assert.deepEqual(await resolve("111"), []);
  data = tree;
  assert.equal((await resolve("111")).at(-1)?.count, 3);
  data = null;
  const fallback = await resolve("111");
  assert.deepEqual(fallback.map(row => row.title), ["Şəxsi əşyalar", "Geyim və ayaqqabılar"]);
  assert.ok(fallback.every(row => !row.count && !row.children.length));
  time += 300_000;
  assert.deepEqual(await resolve("111"), []);
  data = tree;
  await resolve("111");
  data = [];
  assert.deepEqual(await resolve("111"), []);
  data = null;
  assert.deepEqual(await resolve("111"), []);
});
