import { businessListingCount } from "@/features/ownerships/business-listing-count";
import { localProductId } from "@/features/favorites/local-products";
import { localBusinessOffers } from "@/features/ownerships/business-inventory";
import { membershipDetails, membershipListings, membershipOffers } from "./membership-listings";
import assert from "node:assert/strict";
import test from "node:test";
import { benefits, highlights, includedBenefits, plans } from "./plans";

test("Each Birlik listing matches the published comparison and excludes unavailable benefits", () => {
  assert.equal(plans.length, 4);
  plans.forEach((_, index) => {
    const items = includedBenefits(index);
    for (const [title, ...limits] of benefits) {
      const item = items.find(entry => entry.title === title);
      assert.equal(item?.value, limits[index] === false ? undefined : limits[index]);
    }
    for (const row of highlights) assert.equal(items.find(item => item.title === row[0])?.value, row[index + 1]);
  });
  assert.deepEqual(plans.map((_, i) => includedBenefits(i).find(entry => entry.title === "Ofis ziyarəti")?.value), [10, 30, 48, "Limitsiz"]);
});

test("Each membership is an offer with a distinct local ID, the same 1 AZN price on the card and detail page", () => {
  assert.equal(new Set(membershipListings.map(item => item.slug)).size, 4);
  for (const card of membershipListings) {
    const detail = membershipDetails(card, { id: 7, title: "Birlik", status: "active", level: "premium", recommended: true });
    assert.ok(localProductId(card.id));
    assert.equal(card.adType, "offer");
    assert.equal(card.price, "1 ₼");
    assert.equal(card.priceAmount, 1);
    assert.equal(detail.price, card.price);
    assert.equal(detail.priceAmount, card.priceAmount);
    assert.equal(detail.seller?.href, "/ownerships/7");
    assert.doesNotMatch(detail.description ?? "", /₼|AZN/i);
  }
  assert.equal(localProductId("birlik-uzvluk-paketi-5"), false);
});

test("profile search returns membership cards by number and included services", () => {
  const search = (query: string) => localBusinessOffers(membershipOffers, { page: 1, query });
  assert.deepEqual(search("paket 2").items, [membershipListings[1]]);
  assert.deepEqual(search("TV-də iştirak").items, membershipListings.slice(1));
  assert.equal(search("Üzvlük paketi 5").total, 0);
  assert.deepEqual(search("").items, membershipListings);
  assert.deepEqual(search("").contacts, []);
});

test("Birlik card counts the same offers as the profile, independently of search", () => {
  const business = { id: 7, subdomain: "birlik", products_count: 0 };
  const total = localBusinessOffers(membershipOffers, { page: 1, query: "" }).total;
  assert.equal(businessListingCount(business), total);
  assert.equal(businessListingCount({ id: 0 }, "birlik"), total);
  assert.equal(businessListingCount({ ...business, products_count: 2, active_menu_links: ["about"] }), total);
  assert.equal(businessListingCount({ ...business, products_count: 2, active_menu_links: ["products"] }), total + 2);
  assert.equal(businessListingCount({ id: 6, products_count: 48 }), 48);
  assert.equal(businessListingCount({ id: 9 }), 0);
});
