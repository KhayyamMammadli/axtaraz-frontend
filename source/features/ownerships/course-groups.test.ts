import assert from "node:assert/strict";
import { test } from "node:test";
import { courseGroups, groupStart, upcomingGroups } from "./course-groups";

test("the Baku start instant closes a group even with a future end date", () => {
  const start = Date.parse("2026-12-14T15:30:00Z");
  const groups = courseGroups([{ id: 3, title: "PMP" }], {
    3: { schedule: "14.12.2026 – 05.02.2027, 2 ay, saat 19:30–21:00", interest: false },
  });
  assert.equal(groups[0].start, start);
  assert.equal(upcomingGroups(groups, start - 1).length, 1);
  assert.equal(upcomingGroups(groups, start).length, 0);
  assert.equal(upcomingGroups(groups, start + 10000).length, 0);
});

test("invalid dates stay out of the timetable and a date alone closes at local midnight", () => {
  assert.equal(groupStart("1.1.2027"), Date.parse("2026-12-31T20:00:00Z"));
  for (const stamp of ["29.02.2026", "31.04.2027", "12.01.2027, saat 24:00", "12.01.2027, saat 12:67", "Tezliklə"]) {
    assert.equal(groupStart(stamp), undefined);
  }
});

test("groups are ordered by start and hiding an intake does not hide a later one", () => {
  const courses = [{ id: 1, title: "A" }, { id: 2, title: "B" }];
  const groups = courseGroups(courses, {
    1: { schedule: "02.04.2027", interest: false },
    2: { schedule: "01.04.2027", interest: false },
  });
  assert.deepEqual(groups.map(group => group.id), [2, 1]);
  const hidden = [groups[0].key];
  assert.deepEqual(upcomingGroups(groups, 0, hidden).map(group => group.id), [1]);
  const next = courseGroups(courses, { 2: { schedule: "25.05.2027", interest: false } });
  assert.deepEqual(upcomingGroups(next, 0, hidden).map(group => group.id), [2]);
});
