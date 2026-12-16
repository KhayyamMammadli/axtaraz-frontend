import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import photos from "@/components/catalog-photo-index.json";
import { topics, topicLinks } from "@/features/search/discovery-topics";

test("catalog photos use distinct, in-bounds sprite cells, including every topic shortcut", () => {
  const used = new Map<string, string>();
  for (const [key, entry] of Object.entries(photos)) {
    assert(entry.cell >= 0 && entry.cell < entry.columns * entry.rows, key);
    assert(existsSync(join(process.cwd(), "public", entry.file)), entry.file);
    const cell = entry.file + "#" + entry.cell;
    assert(!used.has(cell), `${key} and ${used.get(cell)} share ${cell}`);
    used.set(cell, key);
  }
  const shortcuts = [...new Set(topics.map(([root]) => root))].flatMap(topicLinks);
  assert.equal(new Set(shortcuts.map(item => item.photoKey)).size, topics.length);
  for (const item of shortcuts) assert(item.photoKey && Object.hasOwn(photos, item.photoKey), item.title);
});
