import assert from "node:assert/strict";
import test from "node:test";
import { categoryPreview, previewScope } from "./category-preview";

test("category suggestions survive sorting but never cross a filter, location or category boundary", () => {
  const params = new URLSearchParams("category=79&arepair=renovated&location=Bakı&metro=Nəsimi");
  const result = categoryPreview(79, [{
    id: "1", slug: "menzil", title: "3 otaqlı mənzil", image: "", age: "", price: "200 ₼",
    priceAmount: 200, location: "Bakı", phone: "private-contact", adType: "wanted",
  }], params, 1);
  assert.equal(result.complete, true);
  assert.equal(result.listings[0][7], "wanted");
  assert(!JSON.stringify(result).includes("private-contact"));
  assert.equal(result.scope, previewScope(new URLSearchParams("title=ev&sort=price&metro=Nəsimi&location=Bakı&arepair=renovated&category=79")));
  for (const field of ["category", "arepair", "location", "metro"]) {
    const changed = new URLSearchParams(params);
    changed.delete(field);
    assert.notEqual(previewScope(changed), result.scope);
  }
  assert.equal(categoryPreview(79, [], params, 9).complete, false);
  params.set("title", "ev");
  assert.equal(categoryPreview(79, [], params, 0).complete, false);
});
