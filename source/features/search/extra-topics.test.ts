import assert from "node:assert/strict";
import { test } from "node:test";
import { normalizeCatalogText } from "./catalog-option-matching";
import { extraTopics } from "./extra-topics";
import { matchesDiscovery, discoveryFields } from "./discovery-filters";
import { parseFilters } from "./filter-url";

const samples: [number, string, string][] = [
  [142, "battery", "Akkumulyatorlu uşaq maşını"],
  [143, "tray", "Çıxarıla bilən yemək masası"],
  [145, "seat", "Oturacaqlı yürütəc"],
  [149, "hip", "Bel oturacağı"],
  [150, "bed", "Çarpayı-manej"],
  [151, "slide", "Uşaq sürüşkəni"],
  [152, "pillow", "Uşaq yastığı"],
  [153, "mat", "Oyun xalçası"],
  [154, "parrot", "Korella tutuquşuları"],
  [160, "rex", "Reks dovşanı"],
  [161, "guinea", "Dəniz donuzu"],
  [162, "karabakh", "Qarabağ atı"],
  [163, "aquatic", "Su tısbağası"],
  [164, "snail", "İlbiz"],
];

test("14 leaf categories have scoped filters and reject unspecified details", () => {
  for (const [id, choice, title] of samples) {
    const fields = extraTopics.filter(field => field.categories.includes(id));
    assert.equal(fields.length, 1);
    const [field] = fields;
    assert.ok(field.choices?.[choice]?.[1].test(normalizeCatalogText(title)), title);
    const category = String(id);
    assert.ok(discoveryFields(category).some(item => item.id === field.id));
    const filters = parseFilters({ category, ["adx_" + field.id]: choice });
    assert.deepEqual(filters.attrs?.["dx_" + field.id], [choice]);
    assert.ok(matchesDiscovery({ title }, filters));
    assert.ok(!matchesDiscovery({ title: "Ətraflı məlumat üçün əlaqə saxlayın" }, filters));
  }
});

test("scoped choices combine with OR, reject a denied feature and do not leak across categories", () => {
  const birds = parseFilters({ category: "154", adx_bird_species: "pigeon,turkey" });
  assert.ok(matchesDiscovery({ title: "Hinduşkalar" }, birds));
  assert.ok(matchesDiscovery({ title: "Göyərçinlər" }, birds));
  assert.ok(!matchesDiscovery({ title: "Tutuquşu" }, birds));
  const seats = parseFilters({ category: "143", adx_chair_feature: "fold", adx_bird_species: "parrot" });
  assert.equal(seats.attrs?.dx_bird_species, undefined);
  assert.ok(!matchesDiscovery({ title: "Qatlanan deyil" }, seats));
});
