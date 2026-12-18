import assert from "node:assert/strict";
import { test } from "node:test";
import { searchCategory } from "./catalog-tree";

test("generic search headings keep their scope without renaming the catalog or changing the filter ID", () => {
  const root = { id: 1, title: "Nəqliyyat", children: [], count: 1 };
  const general = { ...root, id: 29, title: "Ümumi" };
  const cars = { ...root, id: 57, title: "Avtomobillər" };
  assert.equal(searchCategory([]), undefined);
  assert.equal(searchCategory([root]), root);
  assert.equal(searchCategory([root, cars]), cars);
  assert.deepEqual(searchCategory([root, general]), { ...general, title: "Nəqliyyat · Ümumi" });
  assert.equal(searchCategory([root, cars, { ...general, title: "Digər" }])?.title, "Avtomobillər · Digər");
  assert.equal(general.title, "Ümumi");
});
