import { test } from "node:test";
import assert from "node:assert/strict";
import { membershipListings } from "@/app/ownerships/birlik/membership-listings";
import type { Ownership } from "@/features/ownerships/api";
import { publishedBusinessListings } from "./frontend-inventory";
import { getListingResults } from "./listing-results";
import { OTHER_SERVICES_CATEGORY, SERVICES_CATEGORY } from "./service-filters";

const owner: Ownership = { id: 7, subdomain: "birlik", title: "Birlik", status: "active", level: "premium", recommended: true };

test("only the correct active profile contributes its public offers", () => {
  assert.deepEqual(publishedBusinessListings([]), []);
  assert.deepEqual(publishedBusinessListings([{ ...owner, id: 9 }]), []);
  assert.deepEqual(publishedBusinessListings([{ ...owner, subdomain: "another" }]), []);
  assert.deepEqual(publishedBusinessListings([owner]).map(row => row.slug), membershipListings.map(row => row.slug));
});

test("business offers use public search, both category levels, price and seller filters", async t => {
  t.mock.method(globalThis, "fetch", async (url: string) => {
    const data = String(url).endsWith("/ownerships") ? [owner] : [];
    return Response.json({ success: true, data, meta: { total: data.length, last_page: 1, current_page: 1 } });
  });
  const term = "Üzvlük paketi";
  const results = await getListingResults(term, {}, []);
  assert.equal(results.count, 4);
  assert.deepEqual(results.items.map(item => item.slug), membershipListings.map(item => item.slug));
  for (const categoryId of [SERVICES_CATEGORY, OTHER_SERVICES_CATEGORY]) {
    const filters = { categoryId, priceFrom: "1", priceTo: "1", sellerType: "business" as const };
    const all = await getListingResults("", filters, []);
    assert.equal(all.items.filter(item => item.business?.id === owner.id).length, 4);
    assert.equal((await getListingResults(term, filters, [], { countOnly: true })).count, 4);
    assert.equal((await getListingResults(term, { ...filters, sellerType: "individual" }, [])).count, 0);
    assert.equal((await getListingResults(term, { categoryId, priceFrom: "2" }, [])).count, 0);
  }
  assert.equal((await getListingResults(term, { categoryId: "1" }, [])).count, 0);
});
