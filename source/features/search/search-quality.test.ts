import { categoryScopeIds, flattenCategories, type CatalogCategory } from "@/features/listings/catalog-tree";
import assert from "node:assert/strict";
import { test } from "node:test";
import type { Listing } from "@/features/listings/data";
import { parseFilters } from "./filter-url";
import { propertyMatches, selectedPropertyFilters } from "./property-filter-values";
import { searchPublicInventory } from "./public-search";
import { propertyRecord } from "./property-record";
import { applicableFacets, recoveryOptions } from "./search-recovery";
import { bestRecovery, recoveryLabel } from "./recovery-counts";
import { descriptionHit, listingScorer, orderListingMatches, rankListings, topSuggestions } from "./search-relevance";

const models = [
  "JBL Flip 6 üçün qab", "JBL Flip 6 replika", "JBL Flip 5", "JBL Flip 60", "JBL Flip 6 Black",
  "JBL Flip 6 Blue", "JBL Flip 6", "JBL Flip 6 Red", "JBL Flip 6 White",
].map((title, i) => ({ title, id: String(i), sample: false }));

test("F085/F089/F091: same first three suggestions and five matching products before replicas and cases", t => {
  const expected = ["6", "4", "5", "7", "8"];
  for (const term of ["JBL Flip 6", "jbl flip6", "ДЖБЛ Флип 6"]) {
    const start = performance.now();
    const score = listingScorer(term);
    const suggestions = models.map(item => ({ ...item, rank: score(item) })).filter(item => item.rank);
    const hits = topSuggestions([...suggestions, { ...suggestions.find(item => item.id === "6")!, id: 6 }]);
    t.diagnostic(term + " · " + (performance.now() - start).toFixed(2) + " ms · 9 sınaq elanı");
    assert.deepEqual(hits.slice(0, 3).map(item => item.id), expected.slice(0, 3));
    assert.deepEqual(rankListings(models, term).slice(0, 5).map(item => item.id), expected);
    assert.deepEqual(orderListingMatches(models, term).slice(0, 5).map(item => item.id), expected);
  }
  assert.equal(rankListings(models, "JBL Flip 6 qara")[0].title, "JBL Flip 6 Black");
  assert.equal(rankListings(models, "JBL Flip 6 üçün qab")[0].id, "0");
  assert.equal(rankListings(models, "JBL Flip 6 replika")[0].id, "1");
  assert.equal(rankListings([{ title: "JBL Flip 5, 6 saat batareya" }], "JBL Flip 6").length, 0);
  assert.equal(rankListings(models, "JBL Flip 9").length, 0);
});

test("F092: indexed and full-catalogue title wins over plain text in row 301", () => {
  const title = { title: "Traktor" };
  const text = { title: "MTZ 82", description: "<b>Traktor</b> satılır" };
  const catalogue = [title, ...Array.from({ length: 299 }, () => ({ title: "Mebel" })), text];
  const indexedPage = [text, title];
  assert.equal(catalogue.length, 301);
  assert.deepEqual(rankListings(catalogue, "трактор"), orderListingMatches(indexedPage, "трактор"));
  assert.deepEqual(orderListingMatches(indexedPage, "трактор"), [title, text]);
  assert.equal(descriptionHit(text, "трактор")?.match, "Traktor");
  assert.equal(descriptionHit({ ...title, description: "Traktor" }, "traktor"), undefined);
  assert.equal(descriptionHit(text, "satılır")?.after.includes("</"), false);
});

test("F092: an empty first page with a positive total defers to the index", async t => {
  const read = t.mock.method(globalThis, "fetch", async () => Response.json({
    success: true, data: [], meta: { total: 301, last_page: 6 },
  }));
  assert.equal(await searchPublicInventory("traktor", {}), null);
  assert.equal(read.mock.callCount(), 1);
});

test("F094: unrelated global attributes stay hidden, explicitly applied fields are removable", () => {
  const facets = [{ id: 2, title: "Əməliyyat sistemi", kind: "options" as const }];
  const item: Listing = {
    title: "Traktor", id: "1", slug: "traktor", price: "", location: "Bakı",
    age: "", image: "", adType: "offer", formFieldValues: { 9: 1 },
  };
  assert.deepEqual(applicableFacets(facets, [item], {}), []);
  assert.deepEqual(applicableFacets(facets, [item], { attrs: { 2: ["iOS"] } }), facets);
  assert.deepEqual(applicableFacets(facets, [{ ...item, formFieldValues: { 2: "iOS" } }], {}), facets);
});

test("F094: remove the most restrictive group and preserve the remaining query on a failed preview", async () => {
  const choices = recoveryOptions(new URLSearchParams("category=79&title=ev&sort=cheap&price_to=100&location=Bakı&metro=28+May&adeed=yes"));
  const signal = new AbortController().signal;
  const best = await bestRecovery(choices, async query => {
    const params = new URLSearchParams(query);
    if (!params.has("metro")) throw new Error("preview unavailable");
    return params.has("price_to") ? 3 : 9;
  }, signal);
  assert.equal(best?.count, 9);
  const params = new URLSearchParams(best?.query);
  assert.equal(params.get("title"), "ev");
  assert.equal(params.get("metro"), "28 May");
  assert.equal(params.get("category"), "79");
  assert.equal(params.get("sort"), "cheap");
  assert.equal(params.has("price_to"), false);
});

test("F121: apartment level, building height, deed status and document type are independent", () => {
  const item: Listing = { title: "Mənzil", id: "1", slug: "home", price: "", location: "Bakı", age: "", image: "", adType: "offer",
    description: "12 mərtəbəli binanın 3-cü mərtəbəsi. Çıxarış yoxdur. Sənəd müqavilədir." };
  const matches = (listing: Listing, options: Record<string, string>) =>
    propertyMatches(listing, selectedPropertyFilters(parseFilters({ category: "79", ...options })));
  assert(matches(item, { rfloor: "3~3", rbuilding_floors: "12~12", adeed: "no" }));
  assert(matches(item, { adocument_type: "contract" }));
  assert(!matches(item, { rfloor: "12~12" }));
  assert(!matches(item, { adeed: "yes" }));
  const property = propertyRecord({ floor: 4, building_floors: 15, deed: false, document_type: "contract" });
  const structured = { ...item, property, description: "Çıxarış var." };
  assert(matches(structured, { rfloor: "4~4", rbuilding_floors: "15~15", adeed: "no", adocument_type: "contract" }));
  assert(!matches(structured, { adocument_type: "deed" }));
  assert(!matches(structured, { adeed: "yes" }));
  assert(!matches({ ...item, description: "" }, { adeed: "no" }));
});

test("F092: suggestions and full search include nested descendants and exclude adjacent branches", () => {
  const node = (id: number, children: CatalogCategory[] = []) => ({ id, children, count: 0, title: String(id) });
  const tree = [node(1, [node(2, [node(3, [node(4)])]), node(5)]), node(6)];
  assert.deepEqual(flattenCategories(tree).map(item => item.id), [1, 2, 3, 4, 5, 6]);
  assert.deepEqual([...categoryScopeIds(tree, 2)], [2, 3, 4]);
  assert.deepEqual([...categoryScopeIds(tree, 4)], [4]);
  assert.deepEqual([...categoryScopeIds([], 7)], [7]);
});

test("F092: changing totals during pagination defer to the index", async t => {
  let page = 0;
  t.mock.method(globalThis, "fetch", async () => Response.json({
    success: true, data: [{ id: ++page, title: "Traktor", id_slug: "traktor" }],
    meta: { total: page + 1, last_page: 2 },
  }));
  assert.equal(await searchPublicInventory("traktor", {}), null);
  assert.equal(page, 2);
});

test("number alternatives state what matches and retain the other search filters", async () => {
  const options = recoveryOptions(new URLSearchParams("category=71&tel_prefix=55&tel_digits=1%3F3&price_to=150&page=2"));
  const best = await bestRecovery(options, async query => query.includes("tel_digits") ? 0 : 2, new AbortController().signal);
  assert(best);
  assert.equal(recoveryLabel(best), "055 prefiksli 2 elanı göstər");
  const params = new URLSearchParams(best.query);
  assert.equal(params.get("price_to"), "150");
  assert.equal(params.get("tel_prefix"), "55");
  assert(!params.has("tel_digits") && !params.has("page"));
  const other = options.find(option => option.removed === "tel_prefix");
  assert(other);
  assert.equal(new URLSearchParams(other.query).get("tel_digits"), "1?3");
  assert.equal(recoveryLabel({ ...other, count: 1 }), "Digər prefikslərdə 1 elanı göstər");
  const group = recoveryOptions(new URLSearchParams("category=71&tel_prefix=55%7C99&tel_digits=1"));
  const digits = group.find(option => option.removed === "tel_digits");
  assert(digits);
  assert.equal(recoveryLabel({ ...digits, count: 3 }), "Seçilmiş prefikslərlə 3 elanı göstər");
});
