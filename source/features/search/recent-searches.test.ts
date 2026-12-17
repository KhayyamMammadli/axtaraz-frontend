import { test } from "node:test";
import assert from "node:assert/strict";
import { recentTerms } from "./recent-searches";

test("recent queries keep five distinct submitted terms in newest-first order", () => {
  assert.deepEqual(recentTerms(["  İPHONE  15 ", "iphone 15", "Bakı", "Prius", "Samsung", "JBL", "Təmir"]),
    ["İPHONE 15", "Bakı", "Prius", "Samsung", "JBL"]);
});

test("corrupt entries, contacts and plate numbers do not become search suggestions", () => {
  assert.deepEqual(recentTerms([null, false, " ", "a".repeat(101), "x@example.org", "050 000 00 00",
    "nömrə 00-XX-000", "00XX000", "mobil nömrə", "050 Azercell"]), ["mobil nömrə", "050 Azercell"]);
  assert.deepEqual(recentTerms({ title: "test" }), []);
});
