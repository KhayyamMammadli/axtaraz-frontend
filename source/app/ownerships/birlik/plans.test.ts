import { localProductId } from "@/features/favorites/local-products";
import { membershipDetails, membershipListings } from "./membership-listings";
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

test("Each membership is an offer with a distinct local ID, standard detail and no public price", () => {
  assert.equal(new Set(membershipListings.map(item => item.slug)).size, 4);
  for (const card of membershipListings) {
    const detail = membershipDetails(card, { id: 7, title: "Birlik", status: "active", level: "premium", recommended: true });
    assert.ok(localProductId(card.id));
    assert.equal(card.adType, "offer");
    assert.equal(card.price, detail.price);
    assert.equal(detail.priceAmount, undefined);
    assert.equal(detail.seller?.href, "/ownerships/7");
    assert.doesNotMatch(detail.description ?? "", /₼|AZN/i);
  }
  assert.equal(localProductId("birlik-uzvluk-paketi-5"), false);
});
