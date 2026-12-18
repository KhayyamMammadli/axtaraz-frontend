import assert from "node:assert/strict";
import { test } from "node:test";
import { authHref, destinationName, loginDestination } from "./login-destination";

test("Sign-up, recovery and OTP preserve the same editor, variant and package", () => {
  for (const target of [
    "/ownerships/1/edit", "/posts/create", "/ownerships/create/details?package=premium&period=90",
    "/ad/create?type=offer&category=71&resume=5a77b387-74a2-4632-a75e-e62817e7b013",
    "/ad/create?type=wanted", "/ad/create?type=lost", "/ad/create?type=offer&edit=15",
  ]) {
    assert.ok(destinationName(target));
    for (const page of ["/login", "/register", "/forgot-password", "/verify-otp", "/login?passwordReset=1"] as const) {
      const url = new URL(authHref(page, target), "https://axtar.az");
      assert.equal(url.searchParams.get("next"), target);
      if (page.includes("passwordReset")) assert.equal(url.searchParams.get("passwordReset"), "1");
    }
  }
});

test("Editor return URLs reject duplicate parameters, unrelated fields and untrusted origins", () => {
  for (const target of [
    "//example.org", "/ownerships/0/edit", "/ownerships/../edit", "/ad/create?type=other", "/ad/create?type=offer&category=72",
    "/ad/create?type=wanted&resume=foo", "/ad/create?type=offer&type=lost",
    "/ownerships/create/details?package=business&period=0", "/ownerships/create/details?package=x&period=90&next=/",
    "/posts/create?redirect=https://example.org", "/posts/create#section",
  ]) assert.equal(loginDestination(target), "/account/listings");
  assert.equal(authHref("/register", null), "/register");
  assert.equal(authHref("/register", ["/posts/create", "/ad/create"]), "/register");
});
