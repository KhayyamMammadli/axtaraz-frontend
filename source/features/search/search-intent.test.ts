import assert from "node:assert/strict";
import { test } from "node:test";
import { listingQuery, orderListingMatches, rankListings } from "./search-relevance";

const rows = [
  { title: "iPhone 13", adType: "lost" },
  { title: "iPhone 13 alıram", adType: "wanted" },
  { title: "iPhone 13 Pro 128 GB", adType: "offer" },
  { title: "Qutu", description: "iPhone 13", adType: "offer" },
  { title: "iPhone 130", adType: "offer" },
] as const;

test("neutral model searches prefer offers, then wanted and lost, then description-only matches", () => {
  assert.deepEqual(rankListings([...rows], "iPhone 13"), [rows[2], rows[1], rows[0], rows[3]]);
  assert.deepEqual(rankListings([...rows], "iPhone 13", true), rows.slice(0, 4));
});

test("an explicit marketplace label can precede or follow a product name", () => {
  for (const [label, type] of [["Axtarılır", "wanted"], ["alıram", "wanted"], ["İTKİN", "lost"],
    ["itib", "lost"], ["təklif edilir", "offer"], ["SATILIR", "offer"]]) {
    for (const query of [label + " iPhone 13", "iPhone 13 " + label]) {
      assert.deepEqual(listingQuery(query), { text: "iPhone 13", type });
    }
    assert.deepEqual(listingQuery(label), { text: "", type });
  }
  for (const text of ["İtkinlər", "iş axtarıram", "JBL Flip 6", "traktor"]) {
    assert.deepEqual(listingQuery(text), { text, type: undefined });
  }
});

test("explicit intent and model numbers still require a real title or description match", () => {
  for (const [query, index] of [["İtkin iPhone 13", 0], ["ayfon 13 axtarılır", 1], ["iPhone 13 satılır", 2]] as const) {
    const { type, text } = listingQuery(query);
    const results = rankListings(rows.filter(item => item.adType === type), text);
    assert.equal(results[0], rows[index]);
    assert(!results.includes(rows[4]));
  }
});

test("reordering an indexed page preserves synonym matches and does not mutate its source", () => {
  const synonym = { title: "Apple smartfon" };
  const indexed = [synonym, rows[0], rows[2]];
  assert.deepEqual(orderListingMatches(indexed, "iPhone 13"), [rows[2], rows[0], synonym]);
  assert.equal(indexed[0], synonym);
});
