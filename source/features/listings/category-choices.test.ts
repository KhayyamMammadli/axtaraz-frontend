import assert from "node:assert/strict";
import { test } from "node:test";
import { sectorCatalog } from "../ownerships/sector-catalog";
import { withTopicLinks } from "../search/discovery-topics";
import { postingChoices, searchChoices } from "./category-choices";
import { otherChoice, otherLabel, postingTopics, readPostingTopic } from "./catalog-additions";
import { matchesDiscovery } from "../search/discovery-filters";
import { initialEditorDraft, listingEditorValues, listingPayload, editorDraft } from "./listing-editor-draft";
import { findPostingCategories, postingGroups, postingIndex } from "./category-picker-data";
import { categoryScopeIds, flattenCategories, type CatalogCategory } from "./catalog-tree";

const tree: CatalogCategory[] = sectorCatalog.filter(row => !row[1]).map(([id, , title]) => ({
  id, title, count: 1, children: sectorCatalog.filter(row => row[1] === id)
    .map(([key, , name]) => ({ id: key, title: name, count: 1, children: [] })),
}));
const roots = tree.map(node => ({ value: String(node.id), label: node.title }));
const leaves = tree.flatMap(node => node.children.length
  ? node.children.map(child => ({ value: String(child.id), label: node.title + " / " + child.title }))
  : [{ value: String(node.id), label: node.title }]);

test("posting retains all 28 branches and uses a lone technical leaf directly", () => {
  const choices = postingChoices(leaves);
  const groups = postingGroups(choices, tree);
  assert.equal(groups.length, 28);
  assert.ok(choices.every(choice => !choice.label.includes("Ümumi")));
  for (const root of tree) {
    const named = root.children.filter(item => item.title !== "Ümumi");
    const group = groups.find(item => item.id === root.id)!;
    const expected = named.length ? named.map(item => item.id) : [root.children[0]?.id ?? root.id];
    const legacy = root.children.find(child => child.title === "Ümumi");
    if (legacy && otherLabel(legacy.id)) expected.push(legacy.id);
    assert.deepEqual(new Set(group.entries.map(item => Number(item.value))), new Set(expected));
    if (named.length && root.id !== 18) {
      assert.equal(group.entries.filter(o => otherChoice(o.label)).length, 1, root.title);
      assert.ok(otherChoice(group.entries.at(-1)!.label));
    }
    if (!named.length) assert.equal(group.entries[0].label, root.title);
  }
});

test("legacy IDs survive edits, bookmarks and parent searches but are not separate choices", () => {
  const menu = flattenCategories(withTopicLinks(tree));
  assert.ok(menu.every(item => item.title !== "Ümumi"));
  const options = searchChoices(roots, leaves);
  assert.equal(new Set(options.map(item => item.value)).size, options.length);
  for (const node of tree) {
    assert.ok(options.some(item => item.value === String(node.id)));
    const legacy = node.children.find(item => item.title === "Ümumi");
    if (!legacy) continue;
    const id = String(legacy.id);
    assert.ok(categoryScopeIds(tree, node.id).has(legacy.id));
    const fallback = otherLabel(legacy.id);
    assert.equal(options.find(item => item.value === id)?.label, fallback);
    const bookmarked = searchChoices(roots, leaves, id);
    assert.equal(bookmarked.find(item => item.value === id)?.label, fallback ?? node.title);
    const editing = postingChoices(leaves, id);
    assert.equal(editing.find(item => item.value === id && !item.topic)?.label, fallback ? node.title + " / " + fallback : node.title);
    if (node.children.length > 1 && !fallback) {
      assert.ok(!postingIndex(editing).some(item => item.option.value === id));
      assert.ok(!postingGroups(editing, tree).some(group => group.entries.some(item => item.value === id)));
    }
  }
});

test("only the exact technical title is omitted, never other named choices", () => {
  const other = { value: "3", label: "Xidmətlər / Digər" };
  const normal = { value: "4", label: "Xidmətlər / Ümumi təmir" };
  assert.deepEqual(postingChoices([{ value: "1", label: "Xidmətlər / ÜMUMİ" }, other, normal]), [other, normal]);
});

test("missing posting searches put the relevant item before less relevant services", () => {
  const index = postingIndex(postingChoices(leaves));
  const other = findPostingCategories(index, "Digər");
  assert.equal(other.length, 9);
  assert.ok(other.every(option => otherChoice(option.label)));
  for (const [query, key] of Object.entries({
    "telefon qabı": "phone-cases", powerbank: "phone-cases", adapter: "phone-cases", kabro: "phone-cases",
    "qoruyucu şüşə": "phone-cases", "telefon ekranı": "phone-parts", dron: "drones",
    karavan: "campers", "elektrik skuter": "e-scooters", "elektrik velosipedi": "e-bikes",
  })) assert.equal(findPostingCategories(index, query)[0]?.topic, key, query);
});

test("a topic survives draft recovery, publication payload, search and edit without a made-up ID", () => {
  for (const { id, key } of postingTopics) {
    const draft = initialEditorDraft([], undefined, String(id));
    draft.postingTopic = key;
    draft.data.description = "Yaxşı vəziyyətdədir.";
    const values = listingEditorValues(editorDraft(draft), "offer", []);
    const result = listingPayload(values, {
      traceId: "test", images: ["photo"], normalizedPrice: "10",
      videoValue: { video: null, autoplay: false, busy: false, removed: false },
    });
    assert.equal(result.category_id, id);
    assert.deepEqual(readPostingTopic(String(id), result.description), { topic: key, description: draft.data.description });
    const item = { title: "Elan", description: result.description };
    for (const candidate of postingTopics.filter(t => t.id === id)) {
      assert.equal(matchesDiscovery(item, { categoryId: String(id), attrs: { dx_topic: [candidate.key] } }),
        candidate.key === key, key + " / " + candidate.key);
    }
    assert.ok(!matchesDiscovery(item, { categoryId: String(id), attrs: { dx_topic: ["other"] } }));
  }
});
