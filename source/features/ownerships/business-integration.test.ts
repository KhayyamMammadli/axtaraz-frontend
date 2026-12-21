import { test } from "node:test";
import assert from "node:assert/strict";
import { businessSchedule } from "./business-schedule";
import { birlikAddress, formatBusinessAddress, mapSearchAddress, publicBusinessLocation, publicPhones, responseTime, subwayDistance, wazeDirections } from "./business-contact";
import { businessDirectory, businessDirectoryHref, matchesBusinessFilters } from "./filter-config";
import { businessShowcase, profilePosts } from "./business-showcase";
import { currentBalance, allowsSocialLinks } from "./business-plans";
import { orderedSections, profileTemplate } from "./create-fields";
import { profileTrust } from "./profile-trust";
import type { BusinessPackage } from "@/features/payments/api";
import type { Ownership } from "./api";

const business: Ownership = {
  id: 1, title: "Biznes", recommended: false, status: "active", level: "start",
  category: { title: "Təlim", id: 4 }, work_days: ["1", "2", "3", "4", "5"],
};

test("F027/F222/F236 hourly status respects overnight shifts, breaks, special closures and unknown times", () => {
  const now = new Date("2026-12-18T21:00:00Z"); // Saturday 01:00 in Baku
  const days = { "5": ["19:00–02:00"], "6": ["10:00-13:00", "14:00-19:00"] };
  const sample = { ...business, work_schedule: { days } };
  assert.equal(businessSchedule(sample, now)?.open, true);
  assert.equal(businessSchedule({ ...sample, work_schedule: { days, exceptions: { "2026-12-19": [] } } }, now)?.open, false);
  assert.match(businessSchedule(sample, new Date("2026-12-19T09:00:00Z"))!.label, /14:00/);
  assert.equal(businessSchedule(business, new Date("2026-12-18T10:00:00Z"))?.open, null);
  assert.equal(businessSchedule({ work_schedule: { days: { "5": ["bad input"] } } }, now)?.open, null);
  assert.equal(businessSchedule({ work_schedule: { days, timezone: "invalid" } }, now), null);
});

test("F208 groups, counts and navigation share the verified filter result", () => {
  const items = Array.from({length: 30}, (_, index) => ({
    ...business, id: index + 1, delivery_available: true, credit_available: index > 0,
    has_active_discount: index > 2, description: "Çatdırılma yoxdur",
  }));
  const { results, selected, facets, pageItems, page, lastPage } = businessDirectory(
    [...items, { ...business, id: 40, description: "Çatdırılma var" }],
    { category: "Təlim", delivery: "Çatdırılma var", credit: "Kredit var", discount: "Endirim var", page: "2" },
  );
  assert.equal(results.length, 27);
  assert.equal(facets.filter(row => matchesBusinessFilters(row, selected)).length, 27);
  assert.deepEqual([page, lastPage, pageItems.length], [2, 2, 3]);
  const url = new URL(businessDirectoryHref("ad", selected, 2), "https://axtar.az");
  assert.equal(url.searchParams.get("credit"), "Kredit var");
  assert.equal(url.searchParams.get("page"), "2");
  assert.equal(businessDirectory([{...business, description: "Çatdırılma var"}], { delivery: "Çatdırılma var" }).results.length, 0);
});

test("F237/F224 expose unique verified public numbers separately from the primary number", () => {
  const sales = { number: "050 111 22 33", purpose: "sales", verified: true, public: true } as const;
  assert.deepEqual(publicPhones({ mobile_number: "0500000000", additional_phones: [
    sales, sales, { ...sales, number: "0500000000" }, { ...sales, public: false, number: "0700000000" },
    { ...sales, verified: false, number: "0770000000" }, { ...sales, purpose: "support", number: "0120000000" },
  ] }), [{ number: "+994501112233", label: "Satış" }, { number: "+994120000000", label: "Dəstək" }]);
});

test("F162/F227/F238 suppress unsupported statistics, other owners' branches and non-Baku metro", () => {
  assert.equal(responseTime({ median_minutes: 0, sufficient: false }), undefined);
  assert.equal(responseTime({ median_minutes: 0.4, sufficient: true }), "1 dəqiqədən az");
  const branch = { id: 1, title: "A", address: "Bakı", address_verified: true };
  assert.equal(profileTrust({ id: 1, branches: [
    { ...branch, status: "inactive" }, { ...branch, public: false }, { ...branch, ownership_id: 2 },
  ] }).locations.length, 0);
  const data = { latitude: 40.4, longitude: 49.8, subway: { id: 10, title: "Sahil", latitude: 40.401, longitude: 49.8, verified: true } };
  assert.equal(subwayDistance({ ...data, city: { id: 2 } }), undefined);
  assert.match(subwayDistance({ ...data, city: { id: 1 } })!, /111 m/);
});

test("F212/F218 campaign cutoffs and showcase order reject stale or unavailable IDs", () => {
  const offer = { id: 1, title: "Elan", price: 10, price_before: 15, image: "", id_slug: "elan", status: "active" };
  const rows = [offer, { ...offer, id: 2, status: "hidden" }, { ...offer, id: 3, discount_ends_at: "2026-03-01T02:00:00+04:00" },
    { ...offer, id: 4, discount_ends_at: "2026-03-01T02:00:00" }];
  const result = businessShowcase(rows, [2, 3, 3, 1, 9], Date.parse("2026-02-28T22:00:00Z"));
  assert.deepEqual(result.showcase.map(row => row.id), [3, 1]);
  assert.deepEqual(result.discounts.map(row => row.id), [1]);
  assert.deepEqual(businessShowcase(rows, [9]).showcase.map(row => row.id), [1, 3, 4]);
});

test("F219 blog links are restricted to the active inventory of the same owner", () => {
  const post = { id: 1, title: "X", slug: "abc", ownership_id: 8, related_products: [{id: 1}, {id: 2}, {id: 3, status: "hidden"}] };
  const result = profilePosts([post, { ...post, ownership_id: 1 }], 8, [
    { id: 1, ownerId: 8, slug: "our-ad" }, { id: 2, ownerId: 9, slug: "other-ad" }, { id: 3, ownerId: 8, slug: "hidden-ad" }]);
  assert.equal(result.length, 1);
  assert.deepEqual(result[0].related_products, [{ id: 1, id_slug: "our-ad" }]);
});

test("F233 public navigation keeps contacts after reviews and offers on home", () => {
  const tabs = ["contact", "offers", "about", "statistics", "ratings", "home", "discounts", "portfolio"].map(id => ({ id }));
  assert.deepEqual(orderedSections(tabs).map(item => item.id),
    ["home", "about", "portfolio", "discounts", "ratings", "contact", "statistics"]);
  assert.deepEqual(orderedSections([{ id: "home" }, { id: "contact" }]).map(tab => tab.id), ["home", "contact"]);
  assert.equal(profileTemplate("__proto__").layout, "standard");
});

test("F241/F354 business package zero balance is valid and inactive packages cannot edit links", () => {
  const item = { id: 2, package: { status: "active", id: 8 }, listings: { remaining: 0 } };
  const plan = { id: 8, features: [{ key: "social_links", value: "1" }] } as BusinessPackage;
  assert.equal(currentBalance(item)?.remaining, 0);
  assert.equal(currentBalance({ ...item, listings: { remaining: -2 } }), undefined);
  assert.equal(allowsSocialLinks(item, [plan]), true);
  assert.equal(allowsSocialLinks({ ...item, package: { status: "expired", id: 8 } }, [plan]), false);
});

test("F228 ratings only show published verified reviews from the intended business", () => {
  const review = { id: 1, ownership_id: 4, stars: 4, status: "published", verified: true, text: "Əla" };
  const result = profileTrust({ id: 4, rating_summary: { verified_only: true, count: 10, average: 4.5 }, reviews: [
    review, review, { ...review, id: 2, ownership_id: 5 }, { ...review, id: 3, status: "pending" },
    { ...review, id: 4, stars: 6 }, { ...review, id: 5, verified: false },
  ] });
  assert.deepEqual(result.reviews, [{ id: 1, stars: 4, text: "Əla" }]);
  assert.equal(result.rating?.count, 10);
});

test("F219 stale owner references and duplicate destinations cannot inflate the business blog count", () => {
  const post = { id: 4, title: "Yazı", slug: "yazi", ownership_id: 8, related_products: [
    { id: 1, ownership_id: 9 }, { id: 2 }, { id: 2 }, { id: 3 }, { id: 4, status: "expired" },
  ] };
  const contacts = [1,2,3,4].map(id => ({ id, ownerId: 8, slug: id === 3 ? "ad-2" : "ad-" + id }));
  assert.equal(profilePosts([post], 8, contacts)[0]?.related_products_count, 1);
});

test("F238 distance follows the pin and disappears if location is unverified", () => {
  const station = { id: 3, verified: true, title: "Sahil", latitude: 40.4, longitude: 49.8 };
  const row = { city: { id: 1 }, subway: station, latitude: 40.401, longitude: 49.8 };
  assert.match(subwayDistance(row)!, /111 m/);
  assert.match(subwayDistance({ ...row, latitude: 40.402 })!, /222 m/);
  assert.equal(subwayDistance({ ...row, city: { id: 1, verified: false } }), undefined);
});

test("F354 a stale active status cannot extend an expired package", () => {
  const plan = { id: 2, features: [{ key: "social_links", value: "1" }] } as BusinessPackage;
  assert.equal(allowsSocialLinks({ id: 1, package: { id: 2, status: "active", ends_at: "2020-12-01T10:00:00+04:00" } }, [plan]), false);
});

test("Public map pin respects address edits, cleared values and profile identity", () => {
  const academy = { ...business, id: 6, subdomain: "aveoacademy" };
  const location = publicBusinessLocation(academy);
  assert.equal(location.address, "Bakı, Mehdi Hüseyn küçəsi 1");
  assert.equal(location.latitude, 40.35717134207949);
  assert.equal(location.longitude, 49.82639231470553);
  for (const address of ["Yeni ünvan", "", "  ", null]) {
    const edited = { ...academy, address };
    assert.equal(publicBusinessLocation(edited), edited);
  }
  assert.equal(publicBusinessLocation({ ...academy, id: 9 }).address, undefined);
  assert.equal(publicBusinessLocation({ ...academy, subdomain: "another" }).address, undefined);
});

test("Waze uses navigation for coordinates and search for a street address", () => {
  const pin = new URL(wazeDirections("40.35,49.82", true)).searchParams;
  assert.equal(pin.get("ll"), "40.35,49.82");
  assert.equal(pin.get("navigate"), "yes");
  const query = new URL(wazeDirections("Bakı, Mehdi Hüseyn küçəsi 1", false)).searchParams;
  assert.equal(query.get("q"), "Bakı, Mehdi Hüseyn küçəsi 1");
  assert.equal(query.has("ll"), false);
});

test("Business addresses follow the same spacing and keep all address components", () => {
  assert.equal(formatBusinessAddress(" Bakı ,  Mehdi   Hüseyn küçəsi 1,\nblok B ,, 5-ci mərtəbə "), "Bakı, Mehdi Hüseyn küçəsi 1, blok B, 5-ci mərtəbə");
  assert.equal(formatBusinessAddress(birlikAddress), birlikAddress);
  assert.equal(formatBusinessAddress(null), "");
  assert.equal(formatBusinessAddress(" , \n"), "");
});

test("Directions retain the building while omitting the indoor instructions", () => {
  const address = "Bakı, Əhməd Rəcəbli küçəsi 233, Çinar Park Biznes Mərkəzi, bina 6";
  assert.equal(mapSearchAddress(address + ", blok B, 5-ci mərtəbə"), address);
  assert.equal(mapSearchAddress(address), address);
});

test("Birlik uses the supplied contact address only when the API omits it", () => {
  const birlik = { ...business, id: 7, subdomain: "birlik" };
  assert.equal(publicBusinessLocation(birlik).address, birlikAddress);
  for (const address of ["Yeni ünvan", null, ""]) {
    assert.equal(publicBusinessLocation({ ...birlik, address }).address, address);
  }
  assert.equal(publicBusinessLocation({ ...birlik, id: 8 }).address, undefined);
  assert.equal(publicBusinessLocation({ ...birlik, subdomain: "another" }).address, undefined);
});
