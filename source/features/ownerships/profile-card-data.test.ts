import { test } from "node:test";
import assert from "node:assert/strict";
import { assignedDomain, cardDomain, cardDestination, cardSubdomain, contactNumber, ownedCardBusiness, profileWebsite } from "./profile-card-data";

test("A card always points to the public business, never the cabinet, personal details or a filtered page", () => {
  const active = { id: 71, status: "active" };
  assert.deepEqual(cardDestination(active, "https://www.axtar.az"), { url: "https://axtar.az/ownerships/71", preview: false });
  assert.equal(cardDestination(active, "http://127.0.0.1:3005")?.preview, true);
  assert.equal(cardDestination({ ...active, status: "pending" }, "https://axtar.az"), undefined);
  assert.equal(cardDestination({ ...active, id: -1 }, "https://axtar.az"), undefined);
  assert.equal(contactNumber("(050) 123 45 67"), "+994501234567");
  assert.equal(contactNumber("invalid"), "");
});

test("Only an explicit local profile preview can export a draft QR, never a public link", () => {
  const draft = { id: 0, status: "draft" };
  const origin = "http://127.0.0.1:3005";
  assert.deepEqual(cardDestination(draft, origin, "birlik"), { url: origin + "/ownerships/birlik", preview: true });
  assert.deepEqual(cardDestination(draft, origin, "tedu"), { url: origin + "/ownerships/tedu", preview: true });
  assert.equal(cardDestination(draft, origin), undefined);
  assert.equal(cardDestination(draft, "https://axtar.az", "birlik"), undefined);
  assert.equal(cardDestination({ ...draft, id: 1 }, origin, "birlik"), undefined);
});

test("A custom website cannot replace the QR, mimic another Axtar business or contain credentials", () => {
  assert.equal(cardDomain("https://AveoAcademy.az/"), "aveoacademy.az");
  assert.equal(assignedDomain("aveoacademy"), "aveoacademy.axtar.az");
  assert.equal(assignedDomain("aveoacademy.axtar.az"), "aveoacademy.axtar.az");
  assert.equal(assignedDomain("wrong.example.com"), "");
  assert.equal(profileWebsite("https://aveoacademy.az/about"), "aveoacademy.az");
  for (const value of ["axtar.az", "another.axtar.az", "a b.az", "https://bad@ok.az", "foo.az/path", "bad..az", "localhost", "bad.az\nX:1"]) {
    assert.equal(cardDomain(value), "");
  }
});

test("Only an active matching record in the authenticated business response grants card access", () => {
  const data = { id: 9, status: "active" };
  assert.deepEqual(ownedCardBusiness(9, {success:true,data}), data);
  for (const value of [{success:true,data:{...data,id:7}}, {success:false,data}, {success:true,data:{...data,status:"inactive"}}, null]) {
    assert.equal(ownedCardBusiness(9, value), undefined);
  }
});

test("F211 a card points only to a published profile", () => {
  const source = { status: "active", id: 35 };
  assert.deepEqual(cardDestination(source, "https://axtar.az"), { url: "https://axtar.az/ownerships/35", preview: false });
  assert.equal(cardDestination({ ...source, id: -1 }, "https://axtar.az"), undefined);
});

test("F235 F352 a subdomain requires a fresh, active premium assignment", () => {
  const plan = { id: 1, status: "active", title: "Premium", ends_at: null };
  const record = { subdomain: "business", package: plan };
  assert.equal(cardSubdomain(record), "business.axtar.az");
  assert.equal(cardSubdomain({ ...record, package: null }), "");
  assert.equal(cardSubdomain({ ...record, package: { ...plan, status: "inactive" } }), "");
  assert.equal(cardSubdomain({ ...record, package: { ...plan, title: "Start" } }), "");
  assert.equal(cardSubdomain({ ...record, subdomain: null }), "");
});

test("A business with a slug is printed with its own stable address /own/{slug}", () => {
  const active = { id: 71, status: "active", slug: "aveo-academy" };
  assert.deepEqual(cardDestination(active, "https://axtar.az"), { url: "https://axtar.az/own/aveo-academy", preview: false });
  assert.deepEqual(cardDestination({ ...active, slug: "Bad Slug" }, "https://axtar.az"), { url: "https://axtar.az/ownerships/71", preview: false });
});
