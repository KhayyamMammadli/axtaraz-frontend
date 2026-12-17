import assert from "node:assert/strict";
import { test } from "node:test";
import { readSellers, toggleSeller } from "./followed-sellers";

const seller = { id: 7, name: "Satıcı", href: "/seller/7?ad=test-1" };

test("a seller is followed once across different ads, independent of product favorites", () => {
  const saved = toggleSeller([], seller);
  assert.deepEqual(readSellers(JSON.stringify(saved)), [seller]);
  assert.deepEqual(toggleSeller(saved, { ...seller, href: "/seller/7?ad=test-2" }), []);
});

test("ignore damaged seller data and links outside the matching seller page", () => {
  assert.deepEqual(readSellers("bad"), []);
  const bad = ["javascript:alert()", "/seller/8?ad=x", "//example.net"].map(href => ({ ...seller, href }));
  assert.deepEqual(readSellers(JSON.stringify([null, ...bad, seller])), [seller]);
});
