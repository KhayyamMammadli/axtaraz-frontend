import assert from "node:assert/strict";
import test from "node:test";
import { academyProgram } from "./academy-programs";

const program = { id: "218", business: { id: 6, name: "AveoAcademy" } };

test("only approved AveoAcademy profile cards open official course pages", () => {
  const paths = Array.from({ length: 48 }, (_, i) => academyProgram(6, { ...program, id: String(171 + i) }));
  assert.equal(new Set(paths).size, 48);
  for (const url of paths) {
    assert.match(url!, /^https:\/\/aveoacademy\.az\/(programs|self-study)\/[\w-]+(\/live-groups\/[a-f0-9-]+)?$/);
  }
  assert.equal(academyProgram(6, { ...program, id: "210" }), "https://aveoacademy.az/programs/program-pgmp");
});

test("a copied name, forged URL, unapproved ID or different business cannot set the destination", () => {
  assert.equal(academyProgram(6, { ...program, business: { ...program.business, id: 7 } }), undefined);
  assert.equal(academyProgram(7, program), undefined);
  assert.equal(academyProgram(undefined, program), undefined);
  for (const id of ["219", "__proto__", "218?url=https://example.org", "//example.org"]) {
    assert.equal(academyProgram(6, { ...program, id }), undefined);
  }
});
