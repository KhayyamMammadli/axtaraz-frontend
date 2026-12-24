import assert from "node:assert/strict";
import test from "node:test";
import { draftScope, isDraftId, trialScope } from "./business-form-store";
import { readOffer } from "./package-draft";

test("draft URLs use only generated identifiers within the current customer's storage", () => {
  const id = "d83329cb-c264-46a3-a787-a950764afbae";
  assert.ok(isDraftId(id));
  for (const invalid of ["", "guest", "published:" + id, "customer:1", id + "/other", "../" + id]) {
    assert.equal(isDraftId(invalid), false);
  }
  const own = draftScope(trialScope(1), id);
  assert.notEqual(own, draftScope(trialScope(2), id));
  assert.notEqual(own, draftScope(trialScope(), id));
  assert.notEqual(own, trialScope(1));
});

test("invalid saved offer types cannot be treated as a package URL", () => {
  const draft = JSON.parse('{"initialPeriod":30,"initialPlan":"plus","offer":["v1"]}');
  assert.equal(readOffer(draft), undefined);
});
