import assert from "node:assert/strict";
import { test } from "node:test";
import { normalizeCatalogTitle } from "./catalog-title";

test("catalog labels and product options share the same legacy corrections", () => {
  const oldName = "Ehtiyyat Hissəsləri və Aksessuarlar";
  const expected = "Ehtiyat hissələri və aksesuarlar";
  assert.equal(normalizeCatalogTitle(oldName), expected);
  assert.equal(normalizeCatalogTitle(oldName + " / Ümumi"), expected + " / Ümumi");
  assert.equal(normalizeCatalogTitle("Elektroika/Telefonlar"), "Elektronika/Telefonlar");
  assert.equal(normalizeCatalogTitle("Elektroika / Telefonlar"), "Elektronika / Telefonlar");
});

test("catalog corrections are exact and leave new or already corrected labels intact", () => {
  for (const title of ["Elektronika", "Ehtiyat hissələri və aksesuarlar", "Elektroika xidməti", "Audio / video", ""]) {
    assert.equal(normalizeCatalogTitle(title), title);
  }
});
