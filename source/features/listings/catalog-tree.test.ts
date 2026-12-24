import { test } from "node:test";
import assert from "node:assert/strict";
import { searchCategory } from "./catalog-tree";

test("ambiguous category titles identify the branch without changing the original path", () => {
  const root = { id: 1, title: "Nəqliyyat", count: 4, children: [] };
  for (const title of ["Ümumi", "Digər"]) {
    const child = { ...root, id: 29, title };
    assert.deepEqual(searchCategory([root, child]), { ...child, title: title === "Ümumi" ? "Digər nəqliyyat" : `Nəqliyyat · ${title}` });
    assert.equal(child.title, title);
  }
  const leaf = { ...root, title: "Avtomobillər" };
  assert.equal(searchCategory([root, leaf]), leaf);
  assert.equal(searchCategory([root]), root);
  assert.equal(searchCategory([]), undefined);
});
