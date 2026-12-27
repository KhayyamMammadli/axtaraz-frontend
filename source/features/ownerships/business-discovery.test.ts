import { test } from "node:test";
import assert from "node:assert/strict";
import { questionIssue } from "./business-discovery";

const row = { title: "Ödəniş necə edilir?", detail: "Kartla.", note: "" };

test("question validation catches incomplete answers and Azerbaijani duplicate questions", () => {
  assert.equal(questionIssue([]), undefined);
  assert.equal(questionIssue([row]), undefined);
  assert.equal(questionIssue([{ ...row, title: "  " }])?.field, "question");
  assert.equal(questionIssue([{ ...row, detail: "  " }])?.field, "answer");
  assert.equal(questionIssue([row, { ...row, title: " ÖDƏNİŞ  NECƏ EDİLİR " }])?.index, 1);
});
