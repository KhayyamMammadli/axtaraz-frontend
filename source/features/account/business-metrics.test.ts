import test from "node:test";
import assert from "node:assert/strict";
import { inquiriesPerActiveListing } from "./report-values";

test("F324 business comparison uses only valid active listing counts", () => {
  assert.equal(inquiriesPerActiveListing(20, 5), "4");
  assert.equal(inquiriesPerActiveListing(0, 5), "0");
  assert.equal(inquiriesPerActiveListing(20, 0), undefined);
  assert.equal(inquiriesPerActiveListing(20), undefined);
  assert.equal(inquiriesPerActiveListing(-1, 5), undefined);
});
