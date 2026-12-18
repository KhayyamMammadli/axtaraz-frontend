import { test } from "node:test";
import assert from "node:assert/strict";
import { trainingListings, trainingInventory } from "./training-inventory";
import { frontendInventory } from "@/features/search/frontend-inventory";
import { getLocalSamples } from "@/features/search/local-samples";
import { localTrainingCenter } from "./local-business";
import { programPath } from "./program-path";
import { trainingPrograms } from "./training-programs";

test("official academy programs are distinct from generated samples", () => {
  assert.equal(getLocalSamples().some(row => row.program), false);
  assert.equal(trainingListings().length, localTrainingCenter() ? 48 : 0);
  assert.equal(new Set(trainingPrograms.map(program => program.slug)).size, 48);
});

test("all published programs open from the same profile and category", { skip: !localTrainingCenter() }, () => {
  const rows = trainingListings();
  assert.equal(localTrainingCenter()?.products_count, rows.length);
  const inventory = trainingInventory("", 1);
  assert.equal(inventory.total, 48);
  assert.equal(inventory.lastPage, 1);
  assert.deepEqual(inventory.items, rows);
  // The older 12-card profile links should still resolve to the complete catalogue.
  for (const page of [2, 3, 4]) {
    const legacy = trainingInventory("", page);
    assert.equal(legacy.page, 1);
    assert.deepEqual(legacy.items, rows);
  }
  const filtered = trainingInventory("PMP", 4);
  assert.equal(filtered.page, 1);
  assert.equal(filtered.total, filtered.items.length);
  assert.ok(filtered.items.some(item => item.program?.id === 1));
  assert.ok(filtered.total < inventory.total);
  assert.equal(rows.filter(row => row.priceAmount).length, 8);
  assert(rows.slice(0, 8).every(row => row.priceAmount));
  assert.deepEqual(frontendInventory("94").filter(row => row.program), rows.slice(0, 8));
  assert.equal(frontendInventory("4", "AveoAcademy PMP")[0]?.program?.id, 1);
  for (const row of rows) {
    assert(row.program);
    const offer = row.program.package ?? row.program.group;
    if (!offer) {
      assert.equal(row.priceAmount, undefined);
      assert.equal(row.price, "Maraq toplanır");
      assert.equal(row.href, "https://aveoacademy.az/programs/" + row.program.slug);
      continue;
    }
    assert.equal(row.priceAmount, offer.price);
    assert.equal(row.href, "https://aveoacademy.az" + offer.path);
  }
});

test("published group and self-study prices remain separate from expressions of interest", () => {
  assert.equal(trainingPrograms.filter(row => row.group).length, 3);
  assert.equal(trainingPrograms.filter(row => row.package).length, 6);
  assert.equal(trainingPrograms.filter(row => !row.package && !row.group).length, 40);
  const pmp = trainingPrograms.find(row => row.title === "PMP® Hazırlığı");
  assert.equal(pmp?.group?.price, 800);
  assert.equal(pmp?.package, undefined);
  const combo = trainingPrograms.find(row => row.group && row.package);
  assert.equal(combo?.group?.price, 219);
  assert.equal(combo?.package?.price, 119);
});

test("legacy catalogue slugs and malformed offer links stay on the official site", () => {
  const program = trainingPrograms.find(row => !row.package && !row.group);
  const group = trainingPrograms.find(row => row.group)?.group;
  assert(program && group);
  const fallback = "https://aveoacademy.az/programs/" + program.slug;
  assert.equal(programPath(program), fallback);
  for (const path of ["https://example.org", "//example.org", "/programs/../other", "/self-study/x?url=y"]) {
    assert.equal(programPath({ ...program, group: { ...group, path } }), fallback);
  }
});
