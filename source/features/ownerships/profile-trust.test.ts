import assert from "node:assert/strict";
import { test } from "node:test";
import { profileTrust } from "./profile-trust";

const summary = { count: 57, average: 4.3, verified_only: true };

test("a rating needs a real sample size, bounded average and verified interactions", () => {
  for (const fields of [{ count: 0 }, { count: 0.25 }, { average: 0 }, { average: 6 }, { average: NaN }, { verified_only: false }]) {
    assert.equal(profileTrust({ rating_summary: { ...summary, ...fields } }).rating, null);
  }
  assert.equal(profileTrust({ rating_summary: summary }).rating?.average, 4.3);
});

test("published replies belong to this business and this review", () => {
  const reply = { ownership_id: 8, review_id: 2, status: "published", text: "Təşəkkürlər" };
  const review = { id: 2, ownership_id: 8, verified: true, status: "published", stars: 4, text: "Yaxşı",
    author_name: "Ülvü", author_public: true, published_at: "2026-02-14", business_response: reply };
  const shown = (fields = {}) => profileTrust({ id: 8, reviews: [{ ...review, ...fields }] }).reviews;
  assert.equal(shown()[0].response?.text, "Təşəkkürlər");
  assert.equal(shown()[0].author, "Ülvü");
  assert.deepEqual(shown({ status: "pending" }), []);
  for (const fields of [{ status: "pending" }, { review_id: 4 }, { ownership_id: 9 }]) {
    assert.equal(shown({ business_response: { ...reply, ...fields } })[0].response, undefined);
  }
});

test("F228 private author fields and invalid calendar dates are not rendered", () => {
  const review = { ownership_id: 7, id: 1, status: "published", verified: true, stars: 5, text: "Əla",
    author_name: "Şəxsi", published_at: "2026-02-31" };
  assert.deepEqual(profileTrust({ id: 7, rating_summary: summary, reviews: [review] }).reviews, [{ id: 1, text: "Əla", stars: 5 }]);
});
