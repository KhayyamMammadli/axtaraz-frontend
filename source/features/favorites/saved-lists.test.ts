import test from "node:test";
import assert from "node:assert/strict";
import { collectionItems, favoriteLocation, favoriteTotal, hasFavorite } from "./saved-lists";
import { trayItems, TRAY_MAX } from "./favorite-tray-store";
import { guideIds } from "../posts/guide-ids";

const selection = {
  ids: { products: [3], ownerships: [4], posts: [5] },
  localProducts: ["birlik-uzvluk-paketi-1"],
  localPostIds: [guideIds.photo],
};

test("Header, tray and collections use the same saved items without mixing kinds", () => {
  assert.equal(favoriteTotal(selection), 5);
  assert.ok(hasFavorite(selection, "posts", guideIds.photo));
  assert.ok(hasFavorite(selection, "products", selection.localProducts[0]));
  assert.ok(hasFavorite(selection, "ownerships", 4));
  assert.ok(hasFavorite(selection, "posts", 5));
  assert.equal(hasFavorite(selection, "products", 4), false);
  assert.equal(hasFavorite(selection, "ownerships", guideIds.photo), false);
  assert.equal(hasFavorite(selection, "posts", selection.localProducts[0]), false);
});

test("A saved guide or local listing can be filed without allowing unknown IDs or external links", () => {
  const article = { title: "Foto", id: guideIds.photo, href: "/post/elan-ucun-telefon-sekilleri", kind: "posts", name: "Sonra bax" };
  const listing = { ...article, id: selection.localProducts[0], kind: "products", href: "/ad/birlik-uzvluk-paketi-1" };
  const rows = [article, listing, { ...article, id: -12345 }, { ...article, kind: "products" },
    { ...listing, href: "//example.com" }, { ...article, href: "javascript:alert(1)" }];
  assert.deepEqual(collectionItems(JSON.stringify(rows)), [article, listing]);
  assert.deepEqual(collectionItems("broken"), []);
});

test("Each tray link opens the corresponding tab", () => {
  for (const kind of Object.keys(selection.ids)) {
    assert.deepEqual(favoriteLocation("?kind=" + kind), { kind, page: 1 });
  }
});

test("Restored tray and collections only link to detail pages matching the favorite kind", () => {
  const business = { kind: "ownerships", id: 15, href: "/ownerships/15", title: "Salon", name: "Bax" };
  const invalid = ["/post/15", "//example.org", "/ownerships/%2e%2e", "/ownerships/a/b",
    "/ownerships/%2f", "/ownerships/%", "/ownerships/\\", "/ownerships/?id=15"];
  const rows = [...invalid.map(href => ({ ...business, href })), business];
  assert.deepEqual(collectionItems(JSON.stringify(rows)), [business]);
  const key = "ownerships:15";
  const tray = rows.map(row => ({ ...row, key, image: "data:text/plain,broken" }));
  assert.deepEqual(trayItems([{ ...business, key: "products:15" }, ...tray, ...tray]), [
    { key, kind: "ownerships", id: 15, href: "/ownerships/15", title: "Salon", image: null },
  ]);
  assert.deepEqual(trayItems(null), []);
});

test("Tray restores newest entries in order, up to its visible limit", () => {
  const entries = Array.from({ length: TRAY_MAX + 2 }, (_, i) => ({
    kind: "products", id: i + 1, key: "products:" + (i + 1), title: "Elan", href: "/ad/test-" + i, image: "/preview.jpg",
  }));
  assert.deepEqual(trayItems(entries), entries.slice(0, TRAY_MAX));
});
