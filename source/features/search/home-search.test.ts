import assert from "node:assert/strict";
import test from "node:test";
import { getLocalSamples } from "./local-samples";
import { rankListings, searchScore } from "./search-relevance";

test("Search understands household, hobby, child and pet queries across scripts", () => {
  const rows = getLocalSamples();
  assert(rows.length > 0);
  const cases: [string, ...string[]][] = [
    ["117-1", "холодильник 350 л"], ["117-2", "стиральная машина 8 кг"],
    ["117-6", "робот пылесос"], ["117-7", "робот пылесос фильтр"],
    ["118-1", "кухонная мебель"], ["119-1", "межкомнатная дверь"],
    ["123-1", "люстра"], ["124-1", "полотенце"], ["127-2", "гладильная доска"],
    ["129-1", "электросамокат"], ["131-2", "виниловая пластинка"],
    ["133-1", "художественная литература"], ["136-2", "билет в театр"],
    ["137-1", "игрушечный поезд"], ["139-2", "школьная сумка"],
    ["143-1", "стульчик для кормления"], ["146-1", "автокресло ISOFIX"],
    ["152-1", "детское постельное бельё"], ["156-1", "сумка для кошки"],
    ["157-1", "внешний фильтр аквариум"], ["160-2", "ангорский кролик"],
    ["162-1", "карабахская лошадь"], ["163-1", "водяная черепаха"],
  ];
  for (const [id, ...queries] of cases) {
    for (const query of queries) assert.equal(rankListings(rows, query)[0]?.id, "sample-" + id, query);
  }
});

test("Azerbaijani compound words and translation keep qualifiers and measurements", () => {
  const mower = { title: "Elektrik ot biçən 1600 W" };
  for (const query of ["otbiçən", "otbicen", "газонокосилка 1600"]) assert(searchScore(mower, query));
  assert.equal(searchScore(mower, "газонокосилка 1200"), 0);
  assert.equal(searchScore({title: "Paltaryuyan 6 kq"}, "стиралка 8 кг"), 0);
  assert.equal(searchScore({title: "Uşaq oturacağı"}, "автокресло"), 0);
  assert.equal(searchScore({title: "Saanen keçi"}, "koza"), 0);
  assert(searchScore({title: "Saanen keçi"}, "коза"));
});
