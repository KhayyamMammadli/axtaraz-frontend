import test from "node:test";
import assert from "node:assert/strict";
import { homeCategories } from "./home-categories";
import { categoryHref } from "@/features/listings/catalog-tree";

test("F020 F021 keep 28 working navigation targets when the catalogue fails or is empty", () => {
  const categories = homeCategories([]);
  assert.equal(new Set(categories.map(row => categoryHref(row.id))).size, 28);
  assert.deepEqual(categories.slice(0,8).map(row => row.id), [2,1,8,3,4,6,9,18]);
  assert.equal(categories.find(row => row.id === 3)?.title, "Daşınmaz əmlak");
});
test("F020 authoritative nonempty catalog can remove and add categories", () => {
  assert.deepEqual(homeCategories([{ id: 94, title: "Yeni bölmə", count: 4, children: [] }]),
    [{ id: 94, title: "Yeni bölmə" }]);
});
