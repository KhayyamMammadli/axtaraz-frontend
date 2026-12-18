import assert from "node:assert/strict";
import test from "node:test";
import { getPosts, postInfo, relatedProducts } from "./api";
import { relatedPosts } from "./post-utils";
import { emptyPost, readPostDraft } from "./post-draft";

const post = { id: 1, slug: "guide", title: "Bələdçi", category: "Nəqliyyat" };

test("F042 F046 F065 active posts beyond page one, without duplicates or drafts", async t => {
  t.mock.method(globalThis, "fetch", async (url: string) => Response.json({
    data: url.endsWith("page=2") ? [post, { ...post, id: 8 }, { ...post, id: 9, status: "draft" }] : [post],
    meta: { last_page: 2 },
  }));
  assert.deepEqual((await getPosts()).map(item => item.id), [1,8]);
});
test("F024 F051 related ads ignore duplicates and inactive products", () => {
  const linked = { ...post, related_products: [{ id: 2 }, { id: 2 }, { id: 3, status: "expired" }] };
  assert.equal(postInfo(linked).related, 1);
  assert.deepEqual(relatedProducts(linked), [{ id: 2 }]);
});
test("F056 topic before recency, excluding current and inactive articles", () => {
  const rows = [post, { ...post, id: 2, category: "Oyun", created_at: "2026-01-01" },
    { ...post, id: 3, created_at: "2025-01-01" }, { ...post, id: 4, status: "draft" }];
  assert.deepEqual(relatedPosts(post, rows).map(item => item.id), [3,2]);
});
test("F057 drafts reject malformed data and retain text and publishing identity", () => {
  const draft = { data: { ...emptyPost, title: "Qaralama" }, business: "12", tags: ["test"] };
  assert.deepEqual(readPostDraft(JSON.stringify(draft)), draft);
  assert.equal(readPostDraft("{"), null);
  assert.equal(readPostDraft(JSON.stringify({ ...draft, tags: [1] })), null);
});

test("F057 explicit handoff is single-use and preserves existing customer work", async () => {
  const { guestKey, handoffKey, resumeGuest, saveDraft } = await import("./post-draft");
  const data = new Map<string, string>();
  const storage = {
    setItem: (key: string, value: string) => { data.set(key, value); },
    getItem: (key: string) => data.get(key) ?? null,
    removeItem: (key: string) => { data.delete(key); },
  };
  const guest = { data: { ...emptyPost, title: "Yeni mətn" }, business: "7", tags: ["Mövzu"] };
  saveDraft(storage, guestKey, guest);
  assert.equal(resumeGuest(storage, "account"), null);
  data.set(handoffKey, "1");
  data.set("account", "existing");
  assert.equal(resumeGuest(storage, "account"), null);
  assert.equal(data.get("account"), "existing");
  assert.ok(data.has(guestKey));
  data.delete("account");
  assert.deepEqual(resumeGuest(storage, "account"), { ...guest, business: "" });
  assert.equal(data.has(guestKey), false);
  assert.equal(resumeGuest(storage, "another"), null);
});

test("F051 F056 links require a valid destination, topics outrank recency and searchable tags survive", async () => {
  const { authorHref } = await import("./post-utils");
  const { postDirectory } = await import("./filter-config");
  const sample = { ...post, tags: ["#Piyada"], ownership_id: 77, created_by: { id: 17, name: "  Aysu  " } };
  assert.equal(authorHref(sample), "/posts?author=Aysu");
  assert.equal(authorHref({ ...sample, ownership: { title: "Biznes" } }), "/ownerships/77");
  const articles = [{ ...post, id: 2, category: "Fərqli", created_at: "2026-01-01" },
    { ...post, id: 3, tags: ["piyada"], category: "", created_at: "2020-01-01" }];
  assert.equal(relatedPosts(sample, articles)[0].id, 3);
  assert.equal(postDirectory(articles, { title: "piyada" }).results.length, 1);
  assert.deepEqual(relatedProducts({ ...sample, related_products: [
    { id: 4, id_slug: "another-4" }, { id: 7, id_slug: ".." }, { id: 8, id_slug: "a/b" }, { id: 9, status: "draft", id_slug: "untitled-9" },
  ] }), [{ id: 4, id_slug: "another-4" }]);
});
