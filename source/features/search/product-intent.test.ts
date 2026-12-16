import assert from "node:assert/strict";
import { test } from "node:test";
import { listingScorer, orderListingMatches, rankListings } from "./search-relevance";

test("product queries rank actual goods first across categories in results and suggestions", () => {
  for (const [query, title, accessory, explicit] of [
    ["Toyota Prius", "Toyota Hibrid Prius 2015", "Toyota Prius əyləc diski", "Toyota Prius əyləc"],
    ["тойота приус", "Toyota Prius 2015", "Toyota Prius ön bufer", "Toyota Prius bufer"],
    ["toyta prius", "Toyota Prius", "Toyota Prius mühərrik dayağı", "Toyota Prius mühərrik"],
    ["Samsung A54", "Samsung Galaxy A54 128 GB", "Samsung A54 ekranı", "Samsung A54 ekran"],
    ["Robot tozsoran", "Robot tozsoran, 5 000 Pa", "Robot tozsoran filtri", "Robot tozsoran filtr"],
    ["Uşaq arabası", "Uşaq arabası Chicco", "Uşaq arabası üçün yağışlıq", "Uşaq arabası yağışlıq"],
    ["Noutbuk", "Noutbuk Lenovo", "Noutbuk sumkası", "Noutbuk sumka"],
    ["Velosiped", "Velosiped + qoruyucu", "Velosiped təkəri", "Velosiped təkər"],
    ["iPhone 15", "iPhone 15, 6.1 düym ekran", "iPhone 15 qabı", "чехол айфон 15"],
  ]) {
    const main = { title };
    const part = { title: accessory };
    const items = [part, main];
    assert.deepEqual(rankListings(items, query), [main, part], query);
    assert.deepEqual(orderListingMatches(items, query), [main, part], query);
    assert(listingScorer(query)(main) > listingScorer(query)(part));
    assert.equal(rankListings(items, explicit)[0], part, explicit);
    assert.deepEqual(rankListings(items, query, true), items);
    assert.deepEqual(rankListings([part], query), [part]);
  }
});

test("category evidence beats an exact title for a part, without hiding it", () => {
  const car = { title: "Toyota Prius 2014", description: "Ehtiyat hissələri yenilənib", category: "Avtomobillər" };
  const part = { title: "Toyota Prius", category: "Ehtiyat hissələri və aksesuarlar" };
  assert.deepEqual(rankListings([part, car], "Toyota Prius"), [car, part]);
  assert.deepEqual(rankListings([part, car], "Toyota Prius ehtiyat hissələri")[0], part);
});
