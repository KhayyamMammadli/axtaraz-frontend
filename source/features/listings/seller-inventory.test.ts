import assert from "node:assert/strict";
import { test } from "node:test";
import type { Listing } from "./data";
import { belongsToIndividual, sellerInventory } from "./seller-inventory";

function listing(id: number, sellerId = 2): Listing {
  return {
    id: String(id), slug: "elan-" + id, title: id === 1 ? "JBL Flip 6" : "Traktor " + id,
    seller: { id: sellerId, name: "Satıcı", href: "/seller/" + sellerId },
    image: "", price: "50 ₼", age: "", location: "",
  };
}
const feed = Array.from({ length: 18 }, (_, index) => {
  const { id, title, slug } = listing(index + 1);
  return { id: Number(id), title, id_slug: slug, price: 50, image: "", ownership_id: null };
});
const verify = async (slug: string) => listing(Number(slug.split("-").at(-1)));

test("only active individual listings with the same customer ID qualify", () => {
  const ad = { customer: { id: 2 }, ownership: null, status: "active" };
  assert(belongsToIndividual(ad, 2));
  assert(!belongsToIndividual(ad, 3));
  for (const change of [{ ownership: { id: 2 } }, { ownership: undefined }, { customer: null }, { status: "inactive" }]) {
    assert(!belongsToIndividual({ ...ad, ...change }, 2));
  }
});

test("the linked ad must belong to the requested seller and match its slug", async () => {
  assert.equal(await sellerInventory(3, "elan-1", "", 1, feed, verify), null);
  assert.equal(await sellerInventory(2, "elan-1", "", 1, feed, async () => listing(2)), null);
  const result = await sellerInventory(2, "elan-1", "", 1, null, verify);
  assert.equal(result?.products.length, 1);
  assert(result?.incomplete);
});

test("seller search does not leak another seller, a different ID or an unchecked row", async () => {
  const result = await sellerInventory(2, "elan-1", "traktor", 1, feed, async slug => {
    if (slug === "elan-2") return listing(2, 3);
    if (slug === "elan-3") return { ...listing(3), id: "333" };
    if (slug === "elan-4") throw new Error("timeout");
    return verify(slug);
  });
  assert.deepEqual(result?.products.map(item => item.id), ["5", "6", "7", "8", "9"]);
  assert(result?.incomplete);
  assert(result?.hasMore);
  const next = await sellerInventory(2, "elan-1", "traktor", 2, feed, verify);
  assert.equal(next?.products[0].id, "10");
  assert.equal(next?.products.length, 8);
  assert.equal(next?.incomplete, false);
});
