import assert from "node:assert/strict";
import test from "node:test";
import { resolveSupportTree } from "./support-tree";

test("The guest bot offers complete local answers in place of empty or demonstration trees", () => {
  for (const input of [null, [], [{id: 1, title: "Variant 1", answer: "Variantlar 1"}], [{ id: 2, title: "Test", answer: " " }]]) {
    const topics = resolveSupportTree(input);
    assert.equal(topics.length, 5);
    const questions = topics.flatMap(topic => topic.children);
    assert.equal(questions.length, 15);
    assert.ok(questions.every(node => node.title && node.answer && !node.children.length));
    assert.equal(new Set(questions.map(node => node.id)).size, questions.length);
  }
});

test("Admin content takes precedence over defaults and placeholder options", () => {
  const title = "Elan yerləşdirmək";
  const leaf = { id: 4, title: "Necə başlayım?", answer: "Kateqoriya seçin.", children: [] };
  const root = { id: 1, title, answer: "", children: [leaf] };
  assert.deepEqual(resolveSupportTree([{ ...root, children: [leaf, {id: 5, title: "Variant 1-1", answer: "1213"}] },
    {id: 3, title: "Variant 3", answer: "Variantlar 3"}]), [root]);
});
