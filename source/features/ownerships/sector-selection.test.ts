import { test } from "node:test";
import assert from "node:assert/strict";
import type { Listing } from "../listings/data";
import { categorySector, categoriesById, sectorCatalog } from "./sector-catalog";
import { activityChoices, activityMenu, toggleArea, areaTitle, buildActivities, changeAreas, listingArea, selectedAreas } from "./sector-selection";
import { defaultMenu, readMenu } from "./profile-menu";
import { editableWorks, emptyWork, previewWorks, readWorks } from "./sector-portfolio";

const options = { groups: false, team: true, catalog: true, trainers: false, birlik: false };
function listing(categoryId: number): Listing {
  return { id: String(categoryId), categoryId: String(categoryId), slug: "test", title: "Test", price: "1 ₼", location: "", age: "", image: "" };
}

test("every catalog node has a valid sector and reaches a business catalog", () => {
  const parents = new Set(sectorCatalog.map(row => row[1]));
  assert.equal(categoriesById.size, sectorCatalog.length);
  assert.equal(sectorCatalog.filter(row => !row[1]).length, 28);
  assert.equal(sectorCatalog.filter(row => !parents.has(row[0])).length, 139);
  for (const [id, parent] of sectorCatalog) {
    if (parent) assert.equal(categoriesById.get(parent)?.[1], 0);
    assert.notEqual(categorySector(id), "general");
    assert.ok(areaTitle(id).length);
    assert.equal(buildActivities([id], [listing(id)], options).catalogs.get("catalog")?.cards[0].categoryId, String(id));
  }
});

test("combine distinct areas, keep broad and specific selections disjoint, keep all unclassified results", () => {
  const areas = changeAreas(defaultMenu, ["auto", "carService", "parts", "auto", "general"]).areas!;
  const result = buildActivities(areas, [57, 96, 56, 42, 999].map(listing), options);
  assert.deepEqual([...result.catalogs.values()].map(group => group.cards.map(card => card.id)), [["57"], ["96"], ["56", "42"]]);
  assert.equal(result.items.filter(item => item.id === "team").length, 1);
  assert.equal(result.needsInventory, true);
  assert.equal(listingArea([1, 56, "parts"], 56), 56);
  assert.equal(listingArea([1, 56, "parts"], 57), 1);
  assert.equal(listingArea([1, 56, "parts"], 42), "parts");
  assert.equal(listingArea([65, 111], 111), 111);
});

test("adding an empty second service does not duplicate inventory or expose empty tabs", () => {
  const result = buildActivities(["education", "consulting"], [listing(4)], { ...options, courses: { 4: {} } });
  assert.equal(result.needsInventory, false);
  assert.deepEqual([...result.catalogs.keys()], ["catalog-education"]);
  const membership = buildActivities(["association", "legal"], [{ ...listing(4), id: "birlik-uzvluk-paketi-1" }], { ...options, birlik: true });
  assert.equal(membership.needsInventory, false);
  assert.equal(membership.catalogs.size, 0);
  assert.equal(membership.items[0].id, "membership");
});

test("stored settings reject unknown fields, preserve order and old sector-only settings", () => {
  const saved = readMenu(JSON.stringify({ ...defaultMenu, areas: [96, 65, 96, 0, "__proto__", "general", null] }));
  assert.deepEqual(selectedAreas(saved, "auto"), [96, 65]);
  assert.deepEqual(selectedAreas({ ...defaultMenu, sector: "education" }, "retail"), ["education"]);
  assert.equal(changeAreas(saved, [65, 96]).sector, "retail");
});

test("draft projects can be added, edited and removed without accepting untrusted links or unpublished sources", () => {
  const base = { clients: [{ id: 1, name: "A" }], projects: [{ id: 9, clientId: 1, title: "Old", description: "Work" }] };
  const changed = { ...editableWorks(base)[0], title: "New" };
  const sample = { ...emptyWork, title: "Second", client: "B", description: "Work", source: "https://example.org" };
  const next = previewWorks(base, readWorks([changed, sample, emptyWork, { ...changed, id: 8 }]));
  assert.deepEqual(next.projects.map(row => row.title), ["New", "Second"]);
  assert.equal(next.projects[1].source, undefined);
  assert.equal(base.projects[0].title, "Old");
  assert.equal(previewWorks(base, []).projects.length, 0);
});

test("a single field picker covers every category and uncategorized activity", () => {
  for (const [id, parent, title] of sectorCatalog) {
    if (title === "Ümumi") {
      assert.ok(!activityChoices.includes(id));
      assert.ok(activityChoices.includes(parent));
      assert.equal(areaTitle(id), areaTitle(parent));
      assert.equal(listingArea([parent, "consulting"], id), parent);
    } else assert.ok(activityChoices.includes(id));
    assert.ok(activityMenu([id], ["products", "about"], false).length);
  }
  assert.ok(activityChoices.includes("association"));
  assert.ok(activityChoices.includes("consulting"));
  assert.equal(new Set(activityChoices).size, activityChoices.length);
  assert.equal(activityChoices.includes("education"), false);
});

test("explicit selections keep the first field until the owner removes or promotes one", () => {
  assert.deepEqual(toggleArea([4], 94), [4, 94]);
  assert.deepEqual(toggleArea(["education", 106], 94), [106]);
  for (const area of [94, "education"] as const) {
    const areas = toggleArea([], area);
    const menu = activityMenu(areas, ["products", "about"], false);
    assert.deepEqual(menu.map(row => row.label), ["Təlimlər", "Qrup cədvəli", "Təlimçilər"]);
    assert.deepEqual(toggleArea(areas, 94), [area]);
    const both = toggleArea(areas, 106);
    assert.deepEqual(both, [area, 106]);
    assert.deepEqual(toggleArea(both, 94), [106]);
    assert.ok(!activityMenu([106], ["products", "about"], false).some(row => row.id === "schedule"));
  }
});

test("empty and hidden fields keep their settings when activities change", () => {
  const settings = { order: ["contact", "about"], hidden: ["trainers"], works: [] };
  assert.deepEqual(changeAreas(settings, [94]).hidden, settings.hidden);
  assert.deepEqual(changeAreas(settings, [106]).order, settings.order);
  assert.deepEqual(activityMenu(["association"], ["about"], true).map(row => row.id), ["membership", "events", "team"]);
  assert.deepEqual(activityMenu([94], ["about"], false).map(row => row.id), ["schedule", "trainers"]);
  assert.deepEqual(activityMenu(["association"], ["products","about"], true).map(row => row.id), ["membership","events","team"]);
});

test("an association gets the same menu labels as Birlik without its private content", () => {
  const links = ["products", "about"];
  const rows = activityMenu(["association"], links, false);
  assert.deepEqual(rows.map(row => row.label), activityMenu(["association"], links, true).map(row => row.label));
  assert.deepEqual(rows.map(row => row.id), ["catalog", "events", "team"]);
  assert.deepEqual(toggleArea([1], 56), [1, 56]);
});

test("legacy general selections merge with the parent without losing hidden menu entries", () => {
  const settings = readMenu(JSON.stringify({ areas: [29, 1, 30], order: ["catalog-30", "about", "catalog-29"], hidden: ["catalog-29"] }));
  assert.deepEqual(settings.areas, [1, 2]);
  assert.deepEqual(settings.order, ["catalog-2", "about", "catalog-1"]);
  assert.deepEqual(settings.hidden, ["catalog-1"]);
  assert.equal(sectorCatalog.filter(row => row[2] === "Ümumi").length, 27);
});
