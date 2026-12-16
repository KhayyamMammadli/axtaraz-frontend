import assert from "node:assert/strict";
import test from "node:test";
import { businessSocialLinks, socialLink } from "./social-links";

test("F354 social handles and public profile links use the correct network", () => {
  assert.equal(socialLink("instagram", "@business"), "https://www.instagram.com/business");
  assert.equal(socialLink("youtube", "youtube.com/@example"), "https://youtube.com/@example");
  assert.equal(socialLink("linkedin", "https://az.linkedin.com/company/aveoacademy"), "https://az.linkedin.com/company/aveoacademy");
  assert.equal(socialLink("x", "https://twitter.com/example"), "https://twitter.com/example");
  assert.deepEqual(businessSocialLinks({instagram: "", x: null, telegram: "another", linkedin: "example"}), [
    { label: "LinkedIn", href: "https://www.linkedin.com/company/example" },
  ]);
});

test("F354 no link for an unrelated domain, redirect, credentials or missing profile", () => {
  for (const value of ["", " ", "https://www.instagram.com/", "https://instagram.com.example.org/company",
    "https://user@instagram.com/business", "https://instagram.com/redirect?url=example", "javascript:alert(1)", "https://facebook.com/foo"]) {
    assert.equal(socialLink("instagram", value), undefined, value);
  }
});

test("TikTok supports business handles and links to profiles only", () => {
  assert.equal(socialLink("tiktok", "@aveo789"), "https://www.tiktok.com/@aveo789");
  assert.equal(socialLink("tiktok", "https://www.tiktok.com/@aveo789"), "https://www.tiktok.com/@aveo789");
  assert.equal(socialLink("tiktok", "https://www.tiktok.com/@aveo789/video/123"), undefined);
  assert.equal(socialLink("tiktok", "https://tiktok.com.example.org/@test"), undefined);
});

test("F354 normalize profile pages and exclude posts, short-link hosts, redirect handlers and invalid handles", () => {
  for (const value of ["https://l.instagram.com/?u=https://example.org", "https://instagram.com/p/photo", "instagram.com", "https://instagram.com/%72edirect"]) {
    assert.equal(socialLink("instagram", value), undefined, value);
  }
  assert.equal(socialLink("tiktok", "@some-invalid-name"), undefined);
  assert.equal(socialLink("facebook", "https://facebook.com/l.php?u=https://example.org"), undefined);
  assert.equal(socialLink("youtube", "https://youtube.com/watch?v=example"), undefined);
  assert.equal(socialLink("x", "https://x.com/user/status/1"), undefined);
  assert.equal(socialLink("instagram", "instagram.com/aveo_academy/?igsh=testing"), "https://instagram.com/aveo_academy/");
  assert.equal(socialLink("facebook", "https://www.facebook.com/profile.php?id=123&tracking=abc"), "https://www.facebook.com/profile.php?id=123");
  assert.equal(socialLink("youtube", "https://www.youtube.com/channel/UCDisY19zsgvb6vMycNWHvFA"), "https://www.youtube.com/channel/UCDisY19zsgvb6vMycNWHvFA");
});
