import assert from "node:assert/strict";
import test from "node:test";
import { letterFileType, publicLetters } from "./reference-letters-data";

const letter = {
  id: 7, ownership_id: 2, approved: true, consent: true, status: "published",
  issuer: "Şirkət", project: "Layihə", issued_at: "2025-04-01", url: "https://example.org/file.pdf?v=1",
};

test("letters require explicit consent, publication, approval and correct business", () => {
  for (const override of [{ consent: false }, { consent: "true" }, { approved: undefined }, { approved: 1 },
    { status: "pending" }, { ownership_id: 8 }, { issuer: " " }, { project: null },
    { issued_at: "2025-02-29" }, { issued_at: "3000-01-01" }]) {
    assert.deepEqual(publicLetters(2, [{ ...letter, ...override }]), []);
  }
});

test("only HTTPS document links are shown, newest first and without private fields", () => {
  for (const url of ["http://example.org/file.png", "https://example.org/file.svg?x=.pdf",
    "https://user@example.org/file.jpg", "javascript:alert(1)", "not a URL"]) {
    assert.deepEqual(publicLetters(2, [{ ...letter, url }]), []);
  }
  const rows = publicLetters(2, [null, { ...letter, private_note: "test" }, letter,
    { ...letter, id: 3, issued_at: "2025-06-15", url: "https://example.org/letter.JPG" }]);
  assert.deepEqual(rows.map(row => [row.id, row.pdf]), [[3, false], [7, true]]);
  assert.equal("private_note" in rows[1], false);
});

test("draft file signatures are checked independently of extension", () => {
  assert.equal(letterFileType(new TextEncoder().encode("<svg>")), undefined);
  assert.equal(letterFileType(new TextEncoder().encode("%PDF-1.7")), "application/pdf");
  assert.equal(letterFileType(new Uint8Array([255, 216, 255])), "image/jpeg");
});
