import assert from "node:assert/strict";
import test from "node:test";
import { AuthError, listingAuthFailure } from "./client-api";
import { isRegisteredEmail, isRegisteredPhone } from "./registration-conflict";

test("Explicit phone conflicts permit an inline login prompt", () => {
  assert.ok(isRegisteredPhone(409, { code: "PHONE_ALREADY_REGISTERED" }));
  assert.ok(isRegisteredPhone(422, { errors: { mobile_number: ["The mobile number has already been taken."] } }));
  assert.ok(isRegisteredPhone(422, { message: "Bu mobil nömrə artıq qeydiyyatdan keçib." }));
});

test("a duplicate email does not imply a registered mobile number", () => {
  const message = "The Email has already been taken.";
  for (const payload of [{ message }, { errors: { email: [message] } }, { code: "EMAIL_ALREADY_EXISTS" },
    { message: "Bu e-poçt ünvanı artıq istifadə olunur." }]) {
    assert.ok(isRegisteredEmail(422, payload));
    assert.equal(isRegisteredPhone(422, payload), false);
  }
  assert.equal(isRegisteredEmail(429, { message }), false);
  assert.equal(isRegisteredEmail(422, { errors: { email: ["The email must be valid."] } }), false);
  assert.equal(isRegisteredEmail(422, { message: "The phone has already been taken." }), false);
});

test("Unrelated registration failures never switch the form to login", () => {
  assert.equal(isRegisteredPhone(422, { message: "Bu e-poçt artıq istifadə olunur." }), false);
  assert.equal(isRegisteredPhone(409, { message: "Qeydiyyat alınmadı." }), false);
  assert.equal(isRegisteredPhone(422, { errors: { mobile_number: ["Formatı yoxlayın."] } }), false);
  assert.equal(isRegisteredPhone(429, { code: "PHONE_ALREADY_REGISTERED" }), false);
});

test("the listing form distinguishes blocked registration from a validation message", () => {
  const refused = new AuthError("Sorğu tamamlanmadı. Yenidən cəhd edin.", 403);
  assert.match(listingAuthFailure(refused, true), /Qeydiyyat.*icazə.*Elan göndərilməyib/);
  assert.match(listingAuthFailure(new TypeError("network"), false), /Hesaba giriş.*Bağlantını/);
  const invalid = new AuthError("Nömrəni yoxlayın.", 422);
  assert.equal(listingAuthFailure(invalid, true), invalid.message);
});
