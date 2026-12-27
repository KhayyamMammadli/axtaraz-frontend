import assert from "node:assert/strict";
import { test } from "node:test";
import { createListingVisit } from "./listing-visit";

function tab() {
  const rows = new Map<string, string>();
  return () => ({
    getItem: (name: string) => rows.get(name) ?? null,
    setItem: (name: string, value: string) => void rows.set(name, value),
    removeItem: (name: string) => void rows.delete(name),
  });
}

test("a phone view and a call are taken once each on the same page", () => {
  const visit = createListingVisit(tab());
  visit.open("5", false);
  assert.deepEqual([visit.take("5", "view"), visit.take("5", "view")], [true, false]);
  assert.deepEqual([visit.take("5", "call"), visit.take("5", "call")], [true, false]);
});

test("leaving the page and coming back starts again", () => {
  const visit = createListingVisit(tab());
  visit.open("5", false);
  visit.take("5", "view");
  visit.close();
  visit.open("6", false);
  assert.equal(visit.take("6", "view"), true);
  visit.close();
  visit.open("5", false);
  assert.equal(visit.take("5", "view"), true);
});

test("a reload of the same page continues the visit, another ad or a new load does not", () => {
  const storage = tab();
  const before = createListingVisit(storage);
  before.open("5", false);
  before.take("5", "view");
  const reloaded = createListingVisit(storage);
  reloaded.open("5", true);
  assert.deepEqual([reloaded.take("5", "view"), reloaded.take("5", "call")], [false, true]);
  const other = createListingVisit(storage);
  other.open("7", true);
  assert.equal(other.take("7", "view"), true);
  const again = createListingVisit(storage);
  again.open("7", false);
  assert.equal(again.take("7", "view"), true);
});

test("an event that was not sent can be taken again; blocked storage does not break the page", () => {
  const visit = createListingVisit(() => { throw new Error("blocked"); });
  visit.open("5", true);
  assert.equal(visit.take("5", "call"), true);
  visit.release("5", "call");
  assert.deepEqual([visit.take("5", "call"), visit.take("5", "call")], [true, false]);
});
