import assert from "node:assert/strict";
import test from "node:test";
import { benefits, highlights, includedBenefits, plans } from "./plans";

test("Each Birlik listing matches the published comparison and excludes unavailable benefits", () => {
  assert.equal(plans.length, 4);
  plans.forEach((_, index) => {
    const items = includedBenefits(index);
    for (const [title, ...limits] of benefits) {
      const item = items.find(entry => entry.title === title);
      assert.equal(item?.value, limits[index] === false ? undefined : limits[index]);
    }
    for (const row of highlights) assert.equal(items.find(item => item.title === row[0])?.value, row[index + 1]);
  });
  assert.deepEqual(plans.map((_, i) => includedBenefits(i).find(entry => entry.title === "Ofis ziyarəti")?.value), [10, 30, 48, "Limitsiz"]);
});
