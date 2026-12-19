import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { topics, topicLinks } from "@/features/search/discovery-topics";

// Categories take their pictures from the API (categories.attachment); discovery topics have static files
test("every topic shortcut has its own static picture", () => {
  const shortcuts = [...new Set(topics.map(([root]) => root))].flatMap(topicLinks);
  assert.equal(new Set(shortcuts.map(item => item.photoKey)).size, topics.length);
  for (const item of shortcuts) {
    assert.match(item.photoKey ?? "", /^topic-[a-z-]+$/, item.title);
    const file = join(process.cwd(), "public/img/catalog-photos/topics", item.photoKey!.slice("topic-".length) + ".webp");
    assert(existsSync(file), file);
  }
});
