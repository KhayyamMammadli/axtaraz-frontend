import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { profileTrust } from "./profile-trust";
import { ProfileTrustSections } from "./profile-trust-sections";

const branch = { id: 1, title: "Filial 1", address: "Bakı, A & B 12/3", address_verified: true };
const summary = { count: 17, average: 4.3, verified_only: true };
const verified = profileTrust({ branches: [branch], rating_summary: summary });
function render(active: string, preview: boolean, trust = verified) {
  return renderToStaticMarkup(createElement(ProfileTrustSections, { active, preview, trust }));
}

test("directions use only unique branches with a verified address", () => {
  const { locations } = profileTrust({ branches: [
    { ...branch, address_verified: false }, branch, branch,
    { ...branch, id: 2, address: " " }, { ...branch, id: -1 },
  ] });
  assert.equal(locations.length, 1);
  const url = new URL(locations[0].directions);
  assert.equal(url.origin, "https://www.google.com");
  assert.equal(url.searchParams.get("destination"), branch.address);
  assert.match(render("branches", false), /Marşrut/);
  assert.doesNotMatch(render("branches", false), /Nümunə/);
});

test("a rating needs a real sample size, bounded average and verified interactions", () => {
  for (const fields of [{ count: 0 }, { count: 0.25 }, { average: 0 }, { average: 6 }, { average: NaN }, { verified_only: false }]) {
    assert.equal(profileTrust({ rating_summary: { ...summary, ...fields } }).rating, null);
  }
  assert.equal(verified.rating?.average, 4.3);
  assert.match(render("ratings", false), /4[,.]3 \/ 5/);
  assert.doesNotMatch(render("ratings", false), /Nümunə/);
});

test("preview branches never route visitors and sample ratings never appear on a live profile", () => {
  for (const active of ["branches", "ratings"]) {
    const preview = render(active, true);
    assert.match(preview, /Nümunə/);
    assert.doesNotMatch(preview, /href=|Filial 1|4[,.]3 \/ 5/);
    assert.equal(render(active, false, profileTrust({})), "");
  }
  assert.equal(render("contact", true), "");
});

test("empty business profiles have a common review entry without editorial samples", () => {
  for (const id of [-1, 4]) {
    const html = render("ratings", false, profileTrust({ id }));
    assert.match(html, /Hələ rəy yazılmayıb/);
    assert.match(html, /Rəy yaz/);
    assert.doesNotMatch(html, /aveoacademy|xülasəsi|textarea|Nümunə/i);
  }
});

test("public verified reviews do not depend on an aggregate being available", () => {
  const review = { ownership_id: 7, id: 1, status: "published", verified: true, stars: 5, text: "Əla" };
  const data = profileTrust({ id: 7, reviews: [review, { ...review, id: 2, status: "pending" }] });
  assert.equal(data.rating, null);
  assert.equal(data.reviews.length, 1);
  assert.match(render("ratings", false, data), /Əla/);
  for (const grant of [{ ownership_id: 8, can_review: true }, { ownership_id: 7, can_review: false }]) {
    assert.ok(profileTrust({ id: 7, review_permissions: grant }).permissions.reviewDenied);
  }
});

test("published replies belong to this business and this review, drafts require explicit grants", () => {
  const reply = { ownership_id: 8, review_id: 2, status: "published", text: "Təşəkkürlər" };
  const review = { id: 2, ownership_id: 8, verified: true, status: "published", stars: 4, text: "Yaxşı",
    author_name: "Ülvü", author_public: true, service: "Təlim", published_at: "2026-02-14", business_response: reply };
  const profile = { id: 8, rating_summary: summary, reviews: [review] };
  const html = render("ratings", false, profileTrust(profile));
  for (const value of ["Ülvü", "Təlim", "2026", "Təşəkkürlər", "4 / 5"]) assert.ok(html.includes(value));
  assert.doesNotMatch(html, /textarea/);
  for (const fields of [{ status: "pending" }, { review_id: 4 }, { ownership_id: 9 }]) {
    assert.doesNotMatch(render("ratings", false, profileTrust({
      ...profile, reviews: [{ ...review, business_response: { ...reply, ...fields } }],
    })), /Təşəkkürlər/);
  }
  const grants = { ownership_id: 8, can_review: true, can_respond: true, can_report: true };
  const granted = render("ratings", false, profileTrust({ ...profile, review_permissions: grants }));
  assert.match(granted, /Rəy yaz/);
  assert.match(granted, /Şikayət hazırla/);
  assert.doesNotMatch(granted, /Cavab yaz/);
  assert.match(render("ratings", false, profileTrust({
    ...profile, reviews: [{ ...review, business_response: null }], review_permissions: grants,
  })), /Cavab yaz/);
  assert.doesNotMatch(render("ratings", false, profileTrust({
    ...profile, review_permissions: { ...grants, ownership_id: 9 },
  })), /textarea/);
});

test("F227 explicit publication and matching ownership are required on business profiles", () => {
  const active = { ...branch, ownership_id: 7, status: "active", public: true };
  assert.equal(profileTrust({ id: 7, branches: [active] }).locations.length, 1);
  assert.deepEqual(profileTrust({ id: 7, branches: [branch,
    { ...active, ownership_id: undefined }, { ...active, public: undefined }, { ...active, status: undefined },
  ] }).locations, []);
});

test("F228 private author fields and invalid calendar dates are not rendered", () => {
  const review = { ownership_id: 7, id: 1, status: "published", verified: true, stars: 5, text: "Əla",
    author_name: "Şəxsi", published_at: "2026-02-31" };
  const data = profileTrust({ id: 7, rating_summary: summary, reviews: [review] });
  assert.deepEqual(data.reviews, [{ id: 1, text: "Əla", stars: 5 }]);
});
