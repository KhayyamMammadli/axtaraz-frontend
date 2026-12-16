import assert from "node:assert/strict";
import { test } from "node:test";
import type { BlogPost } from "./api";
import { matchesPostFilters, postDirectory } from "./filter-config";
import { postDirectoryHref } from "./post-filter-url";

const posts: BlogPost[] = [
  { id: 1, title: "Bakı", slug: "baki", description: "<p>Yaşıl bağ</p>", created_by: { id: 1, name: "Aysel" }, category: "Şəhər", view_count: 10, created_at: "2025-02-03" },
  { id: 2, title: "Bağ", slug: "bag", ownership: { title: "Bakı MMC" }, created_by: { id: 1, name: "Aysel" }, category: { title: "Şəhər" }, view_count: 40, created_at: "2025-02-01" },
  { id: 3, title: "Musiqi", slug: "musiqi", created_by: { id: 1, name: "Aysel" }, category: "Sənət", view_count: 5, created_at: "2025-02-02" },
];

test("filters use actual blog categories and business names and omit absent metadata", () => {
  const { config } = postDirectory(posts, {});
  assert.deepEqual(config.fields.find(field => field.key === "author")?.options, ["Bütün müəlliflər", "Aysel", "Bakı MMC"]);
  assert.equal(config.fields.find(field => field.key === "postCategory")?.options.length, 3);
  const minimal = postDirectory([{ id: 4, title: "Ad", slug: "ad" }], {});
  assert.deepEqual(minimal.config.fields.map(field => field.key), ["sort"]);
  assert.deepEqual(minimal.config.fields[0].options, ["newest", "oldest"]);
});

test("search covers body, accents and author, filters combine and preview matches", () => {
  const results = postDirectory(posts, { title: "baki bag", author: ["Aysel", "Bakı MMC"], postCategory: "Şəhər", sort: "popular" });
  assert.deepEqual(results.results.map(post => post.id), [2, 1]);
  assert.equal(results.facets.filter(row => matchesPostFilters(row, { author: ["Bakı MMC"] })).length, 1);
  assert.equal(postDirectory(posts, { title: "yasil", author: "Bakı MMC" }).results.length, 0);
  assert.equal(postDirectory(posts, { title: "yasil", author: "Aysel" }).results.length, 1);
});

test("date and view sorting are mutually exclusive and do not mutate the original rows", () => {
  for (const [sort, expected] of Object.entries({ newest: [1, 3, 2], oldest: [2, 3, 1], popular: [2, 1, 3], unpopular: [3, 1, 2] })) {
    assert.deepEqual(postDirectory(posts, { sort }).results.map(post => post.id), expected);
  }
  assert.deepEqual(posts.map(post => post.id), [1, 2, 3]);
});

test("a link keeps search and repeated authors while reset keeps the current term", () => {
  const { selected, title } = postDirectory(posts, { title: "bağ", author: ["Aysel", "Bakı MMC", "Aysel"], sort: ["popular", "oldest"] });
  const url = new URL(postDirectoryHref(title, selected), "https://axtar.az");
  assert.deepEqual(url.searchParams.getAll("author"), ["Aysel", "Bakı MMC"]);
  assert.deepEqual(url.searchParams.getAll("sort"), ["popular"]);
  assert.equal(url.searchParams.get("title"), "bağ");
  assert.equal(postDirectoryHref("Bakı", {}), "/posts?title=Bak%C4%B1");
  assert.equal(postDirectoryHref("", {}), "/posts");
});
