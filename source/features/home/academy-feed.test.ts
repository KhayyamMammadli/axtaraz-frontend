import { test } from "node:test";
import assert from "node:assert/strict";
import { trainingListings } from "../ownerships/training-inventory";
import { withAcademyCourses } from "./academy-feed";

const courses = trainingListings();
test("academy does not grant its programs paid placement or invent prices", () => {
  for (const tab of ["premium", "vip", "urgent", "recommended"] as const) {
    assert.deepEqual(withAcademyCourses([], courses, tab), []);
  }
  const latest = withAcademyCourses([], courses, "latest");
  assert.equal(latest.length, process.env.NODE_ENV === "development" ? 8 : 0);
  assert(latest.every(item => item.priceAmount));
  assert.deepEqual(withAcademyCourses([], courses, "sale"), latest.filter(item => item.oldPrice));
});

test("local courses do not duplicate, reorder server rows or reshuffle on pagination", { skip: !courses.length }, () => {
  const items = Array.from({length: 50}, (_, i) => ({...courses[0], id: String(i)}));
  const first = withAcademyCourses(items.slice(0, 25), courses, "latest");
  const next = withAcademyCourses(items, [...courses, ...courses], "latest");
  assert.deepEqual(next.slice(0, first.length), first);
  assert.deepEqual(next.filter(item => !item.id.startsWith("aveo-")), items);
  assert.deepEqual(withAcademyCourses(first, courses, "latest"), first);
});
