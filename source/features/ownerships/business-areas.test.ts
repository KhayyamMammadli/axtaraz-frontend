import { test } from "node:test";
import assert from "node:assert/strict";
import type { Ownership } from "./api";
import { businessEntry, previewEntry, rankEntries } from "../search/universal-search";
import { initialAreas, primaryCategory, publishedAreas } from "./business-areas";
import { activityChoices, activityMenu, toggleArea } from "./sector-selection";
import { sectorCatalog } from "./sector-catalog";
import { businessDirectory } from "./filter-config";
import { defaultMenu } from "./profile-menu";

const sample: Ownership = { id: 180, status: "active", recommended: false, level: "start", title: "Sınaq", category: {id: 4, title: "Xidmətlər"} };

test("every available activity maps to one of the creation API's 28 top level categories", () => {
  const roots = new Set(sectorCatalog.filter(row => !row[1]).map(row => row[0]));
  assert.equal(roots.size, 28);
  for (const area of activityChoices) assert.ok(roots.has(primaryCategory(area)!), String(area));
  assert.equal(primaryCategory(94), 4);
  assert.equal(primaryCategory(79), 3);
  assert.equal(primaryCategory(57), 1);
  assert.equal(primaryCategory("association"), 4);
  assert.equal(primaryCategory(123456), undefined);
  assert.equal(primaryCategory(), undefined);
});

test("editing keeps old selections and never publishes private changes", () => {
  const saved = { order: ["portfolio"], hidden: ["schedule"], areas: [79, 94] };
  assert.deepEqual(initialAreas(sample, defaultMenu).areas, [4]);
  assert.deepEqual(initialAreas(sample, defaultMenu, "3").areas, [3]);
  assert.deepEqual(initialAreas(sample, saved, "3"), saved);
  assert.deepEqual(publishedAreas(sample), []);
  assert.equal(businessDirectory([sample], { title: "Mənzillər" }).results.length, 0);
  const academy = { ...sample, id: 6, subdomain: "aveoacademy" };
  assert.deepEqual(initialAreas(academy, defaultMenu).areas, ["education", "consulting"]);
  assert.deepEqual(initialAreas({ ...academy, activity_areas: [79, 94] }, defaultMenu).areas, [79, 94]);
  assert.deepEqual(initialAreas(academy, saved), saved);
});

test("card label, compact and full search and directory filters agree after changing the primary area", () => {
  const business = { ...sample, activity_areas: [94, 79, "consulting", 94, -1, "__proto__"] };
  const fields = publishedAreas(business);
  assert.deepEqual(fields, [94, 79, "consulting"]);
  assert.equal(businessEntry(business).detail, "Təhsil və təlim");
  for (const title of ["Mənzillər", "Konsaltinq", "Təhsil və təlim", "Daşınmaz Əmlak"]) {
    assert.equal(businessDirectory([business], {title}).results.length, 1, title);
    assert.equal(rankEntries([business], title, item => previewEntry(businessEntry(item)), "businesses").length, 1, title);
    const result = businessDirectory([business, { ...sample, id: 181 }], {category: title});
    assert.deepEqual(result.selected.category, [title]);
    assert.equal(result.results.length, 1);
  }
  const remaining = toggleArea(fields, 94);
  assert.equal(primaryCategory(remaining[0]), 3);
  assert.equal(businessEntry({ ...business, activity_areas: remaining }).detail, "Mənzillər");
  assert.deepEqual(activityMenu([94,"consulting"],["products"],false).map(item => item.label),
    activityMenu(["education","consulting"],["products"],false).map(item => item.label));
});

test("AveoAcademy is found by either activity independent of the slogan and the primary badge", () => {
  const academy = { ...sample, id: 6, subdomain: "aveoacademy", title: "AveoAcademy" };
  const activities = publishedAreas(academy);
  for (const order of [activities, [...activities].reverse()]) {
    const entry = { ...academy, activity_areas: order };
    for (const title of ["Təhsil", "Konsaltinq"]) {
      assert.equal(businessDirectory([entry, sample], { title }).results.length, 1);
      assert.equal(rankEntries([entry], title, item => previewEntry(businessEntry(item)), "businesses").length, 1);
    }
    for (const category of ["Təhsil və təlim", "Konsaltinq"]) {
      const matches = businessDirectory([entry, sample], { category });
      assert.deepEqual(matches.selected.category, [category]);
      assert.deepEqual(matches.results.map(row => row.id), [6]);
    }
  }
});
