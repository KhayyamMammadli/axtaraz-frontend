import { test } from "node:test";
import assert from "node:assert/strict";
import { arrivalId, newCardId, readCards, updateCards } from "./card-registry-data";

const id = newCardId();
const registration = { type: "register", id, name: "Sınaq", role: "Direktor" } as const;

test("employee card URLs accept a single opaque token without contact data", () => {
  assert.notEqual(newCardId(), id);
  assert.equal(arrivalId(new URLSearchParams({ card: id })), id);
  for (const query of ["", "card=invalid", "card=" + id + "&card=" + id, "card=" + id + "0"]) {
    assert.equal(arrivalId(new URLSearchParams(query)), null);
  }
});

test("repeat downloads never reset scans or assign a previously printed card to another employee", () => {
  const cards = updateCards([], registration)!;
  const seen = updateCards(cards, { type: "scan", id })!;
  assert.equal(seen[0].scans, 1);
  assert.equal(updateCards(seen, registration), seen);
  assert.equal(updateCards(seen, { ...registration, name: "Başqa" }), null);
  const disabled = updateCards(seen, { type: "disable", id })!;
  assert.deepEqual(disabled[0], { id, name: "Sınaq", role: "Direktor", scans: 1, disabled: true });
  assert.equal(updateCards(disabled, registration), null);
  assert.equal(updateCards(disabled, { type: "scan", id }), null);
  assert.equal(updateCards(disabled, { type: "scan", id: newCardId() }), null);
});

test("the browser registry rejects corrupt data and excludes private contact fields", () => {
  const card = updateCards([], registration)![0];
  assert.equal(updateCards([], { ...registration, name: " " }), null);
  assert.deepEqual(readCards(null), []);
  assert.deepEqual(readCards(JSON.stringify([{ ...card, email: "example", phone: "123", address: "address" }])), [card]);
  for (const raw of ["{", "{}", JSON.stringify([card, card]), JSON.stringify([{ ...card, disabled: "false" }])]) {
    assert.equal(readCards(raw), null);
  }
});
