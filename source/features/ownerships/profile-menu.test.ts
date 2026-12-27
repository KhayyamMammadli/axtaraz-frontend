import assert from "node:assert/strict";
import { test } from "node:test";
import { arrangeMenu, defaultMenu, moveSection, readMenu, toggleSection } from "./profile-menu";

const rows = ["home", "about", "portfolio", "ratings", "contact"].map(id => ({ id, label: id }));

test("profile navigation keeps home fixed and restores hidden tabs at their chosen position", () => {
  const ordered = moveSection(defaultMenu, rows, "portfolio", -1);
  const draft = toggleSection(ordered, "portfolio");
  assert.deepEqual(arrangeMenu(rows, draft).map(row => row.id), ["home", "about", "ratings", "contact"]);
  assert.deepEqual(arrangeMenu(rows, draft, true), arrangeMenu(rows, toggleSection(draft, "portfolio")));
  assert.equal(arrangeMenu(rows, ordered)[1].id, "portfolio");
  assert.equal(toggleSection(draft, "home"), draft);
  assert.equal(moveSection(draft, rows, "portfolio", -1), draft);
  assert.equal(moveSection(draft, rows, "contact", 1), draft);
  assert.deepEqual(arrangeMenu(rows, defaultMenu), rows);
});

test("stored menus cannot inject a private tab, remove home or duplicate links", () => {
  assert.deepEqual(readMenu("{"), defaultMenu);
  assert.deepEqual(readMenu('{"order":[null],"hidden":[]}'), defaultMenu);
  const settings = readMenu('{"order":["statistics","contact","home","contact"],"hidden":["home","about"]}');
  assert.deepEqual(arrangeMenu(rows, settings).map(row => row.id), ["home", "contact", "portfolio", "ratings"]);
});

test("new sections appear automatically and hidden campaigns stay hidden when they resume", () => {
  const settings = toggleSection(defaultMenu, "discounts");
  const updated = moveSection(settings, rows, "about", 1);
  const expanded = [...rows, { id: "discounts", label: "Kampaniyalar" }, { id: "posts", label: "Bloqlar" }];
  assert.deepEqual(arrangeMenu(expanded, readMenu(JSON.stringify(updated))).map(row => row.id),
    ["home", "portfolio", "about", "ratings", "contact", "posts"]);
});
