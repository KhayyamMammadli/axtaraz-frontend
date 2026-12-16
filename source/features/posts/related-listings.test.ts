import assert from "node:assert/strict";
import test from "node:test";
import { postInfo, relatedProducts, type BlogPost } from "./api";
import { resolvePostLinks } from "./related-listings";

const article: BlogPost = {
  id: 9, title: "Təlim", slug: "telim", ownership_id: 5,
  related_products: [{ id: 1, id_slug: "old" }, { id: 2 }, { id: 3 }, { id: 1 }],
};
const ad = { id: 1, id_slug: "new", title: "Kurs", status: "active", ownership_id: 5 };

test("F051 F219 resolve only active same-business references using the current listing address", () => {
  const [post] = resolvePostLinks([article], [ad,
    { ...ad, id: 2, ownership_id: 8, id_slug: "other" },
    { ...ad, id: 3, status: "expired", id_slug: "expired" },
    { ...ad, id: 4, id_slug: "not-related" },
  ]);
  assert.deepEqual(relatedProducts(post).map(item => item.id_slug), ["new"]);
  assert.equal(postInfo(post).related, 1);
  assert.equal(article.related_products?.[0].id_slug, "old");
  assert.equal(postInfo(resolvePostLinks([article], [])[0]).related, 0);
});

test("F067 F219 an unavailable feed requires business proof, and explicit owner conflicts are rejected", () => {
  assert.deepEqual(relatedProducts(resolvePostLinks([article], null)[0]), []);
  const explicit = { ...article, related_products: [ad, { ...ad, id: 2, id_slug: "wrong", ownership: { id: 8 } }] };
  assert.deepEqual(relatedProducts(resolvePostLinks([explicit], null)[0]), [ad]);
  assert.deepEqual(relatedProducts(resolvePostLinks([explicit], [{ ...ad, ownership_id: 8 }])[0]), []);
  assert.equal(postInfo(resolvePostLinks([{ ...article, ownership_id: null }], null)[0]).related, 1);
});

test("F024 F051 different IDs sharing one destination render a single link and count", () => {
  const post = { ...article, related_products: [ad, { ...ad, id: 2 }] };
  assert.deepEqual(relatedProducts(post), [ad]);
  assert.equal(postInfo(post).related, 1);
});
