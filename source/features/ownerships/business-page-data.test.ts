import assert from "node:assert/strict";
import { test } from "node:test";
import type { Ownership } from "./api";
import { linkCode } from "./business-events";
import { settingsFrom, withPage, type BusinessPage } from "./business-page-data";
import { publicTeam } from "./team-members";
import { profileTrust } from "./profile-trust";

const page: BusinessPage = {
  features: ["reviews"], menu: { order: ["about"], hidden: ["gallery"] }, home: null, activity_areas: ["94"],
  sections: { faq: [], videos: [], certificates: [], partners: [], branches: [], jobs: [], works: [], team: [{ title: "Ad", detail: "Vəzifə", note: "" }] },
  delivery_available: true, credit_available: false, reviews_enabled: true, profile_views: 4, products_views_sum: 6,
  rating_summary: { visible: false, threshold: 50, average: null, count: null, stars: null },
  reviews: [{ id: 3, stars: 4, text: "Yaxşı", author_name: "Ülvü", published_at: "2026-02-14", reply: "Təşəkkürlər", replied_at: null }],
};
const business = { id: 7, title: "Ad", status: "active", recommended: false, level: "simple", page } as Ownership;

test("team, reviews and views of the API page reach the profile", () => {
  const shown = withPage(business);
  assert.deepEqual(publicTeam(shown).map(item => item.name), ["Ad"]);
  const trust = profileTrust(shown);
  assert.equal(trust.rating, null);
  assert.deepEqual([trust.reviews[0].author, trust.reviews[0].response?.text], ["Ülvü", "Təşəkkürlər"]);
  assert.deepEqual([shown.profile_views, shown.products_views_sum], [4, 6]);
  assert.equal(withPage({ ...business, page: null }).public_team, undefined);
});

test("the average appears only when the API opens it", () => {
  const summary = { visible: true, threshold: 50, average: 4.3, count: 50, stars: { 5: 50 } };
  assert.equal(profileTrust(withPage({ ...business, page: { ...page, rating_summary: summary } })).rating?.average, 4.3);
});

test("menu settings have defaults and ad link codes are checked", () => {
  assert.deepEqual(settingsFrom(page).menu.hidden, ["gallery"]);
  assert.equal(settingsFrom(null).home, undefined);
  assert.equal(linkCode("?r=abcd1234"), "abcd1234");
  for (const search of ["", "?r=short", "?r=abcd12345", "?r=abcd%2F234"]) assert.equal(linkCode(search), undefined);
});
