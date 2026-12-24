import test from "node:test";
import assert from "node:assert/strict";
import { addView, trialInsights } from "./business-insights";
import { supportOrder, workDue, deadline, supportChange, type SupportTrial } from "./advanced-support-trial";
import { packageQuotes } from "./package-match";
import { pageAction } from "./trial-page";
import type { TrialMembership } from "./trial-membership";

const now = Date.parse("2026-12-04T17:30:00+04:00");
const base: TrialMembership = {
  slug: "premium",
  name: "Mebel",
  term: { start: now - 10000, days: 30 },
  listings: [{ id: "01", price: 345, at: now - 60, title: "Masa", promotions: [] }],
};
const trial = { name: "Mebel", slogan: "", about: "" };
const day = 86400000;
const plan = (tier: number) => (id: number) => packageQuotes(30)[tier].ids.has(id);
test("30 Baku days exclude expired views, aggregate only product inquiries and keep older outstanding messages", () => {
  let viewDays = addView(undefined, "01", now - 30 * day);
  for (let i = 0; i < 10; i++) viewDays = addView(viewDays, "01", now - 29 * day);
  const business = {
    ...base,
    activity: {
      viewDays,
      views: { "01": 400 },
      tickets: [{ kind: "message" as const, text: "?", id: "m", created: now - 31 * day }],
    },
  };
  const a = trialInsights(business, trial, now);
  assert.equal(a.waiting, 1);
  assert.equal(a.inquiries, 0);
  assert.equal(a.ranked[0].views, 10);
  assert.ok(a.tips.some((t) => t.title.includes("Masa")));
  const b = pageAction(
    business,
    { type: "ticket", item: { kind: "price", id: "q", text: "?", ad: "01", created: now } },
    now,
  )!;
  assert.equal(trialInsights(b, trial, now).ranked[0].inquiries, 1);
  assert.equal(trialInsights(b, trial, now + day).ranked.length, 0);
  assert.equal(Object.keys(addView(viewDays, "01", now + day)).length, 1);
});
test("access and the three services follow the package without changing the original feature IDs", () => {
  const all = packageQuotes(30);
  assert.deepEqual(
    all[5].items
      .filter((s) => [19, 74, 79].includes(s.id))
      .sort((a, b) => a.id - b.id)
      .map((s) => s.ids),
    [[19, 58], [74], [79, 80, 81]],
  );
  const help = {
    type: "help",
    event: { type: "create", topic: "advice", text: "Sual", critical: false },
  } as const;
  assert.equal(pageAction({ ...base, slug: "pro" }, help, now), undefined);
  assert.equal(pageAction(base, help, now)?.activity?.support?.requests.length, 1);
  assert.equal(pageAction(base, { type: "help", event: { type: "manager", name: "A" } }, now), undefined);
});
test("critical issues precede package priority and oldest equal requests come first", () => {
  const request = (tier: number, at: number, critical = false) =>
    supportChange(
      { requests: [] },
      { type: "create", topic: "general", text: "Test", critical },
      plan(tier),
      at,
    )!.requests[0];
  const a = request(0, 1),
    b = request(2, 2),
    c = request(5, 4),
    d = request(0, 5, true),
    e = request(2, 3);
  assert.deepEqual([a, c, e, d, b].sort(supportOrder), [d, c, b, e, a]);
});
test("Enterprise trials retain original targets, manager handover and response history", () => {
  const access = plan(5);
  const create = {
    type: "create",
    topic: "custom",
    system: "Anbar",
    critical: false,
    text: "Dayanıb",
  } as const;
  let state: SupportTrial = { requests: [] };
  assert.equal(supportChange(state, create, plan(4), now), undefined);
  assert.equal(supportChange(state, { ...create, system: " " }, access, now), undefined);
  state = supportChange(state, create, access, now)!;
  const reply = { type: "reply", id: 1, text: "Baxırıq" } as const;
  assert.equal(supportChange(state, reply, access, now), undefined);
  state = supportChange(state, { type: "manager", name: "A" }, access, now)!;
  state = supportChange(state, reply, access, now)!;
  state = supportChange(state, { type: "manager", name: "B" }, access, now)!;
  state = supportChange(state, { type: "targets", targets: { response: 2, resolution: 6 } }, access, now)!;
  state = supportChange(state, { type: "resolve", id: 1, text: "Hazır" }, access, now + 5)!;
  const [original, next] = supportChange(state, create, access, now + 7)!
    .requests.slice()
    .reverse();
  assert.equal(original.targets?.response, 1);
  assert.equal(next.targets?.response, 2);
  assert.equal(original.answeredBy, "A");
  assert.equal(next.manager, "B");
  assert.equal(original.solution, "Hazır");
});
test("time goals skip weekends and outside office hours and don't erase missed initial responses", () => {
  const monday = Date.parse("2026-12-07T09:30:00+04:00");
  assert.equal(workDue(now, 1), monday);
  assert.equal(workDue(now, 0.5), now + 1800000);
  assert.equal(deadline(now, 1, monday + 1, monday + 2, true).state, "Gecikib");
  assert.equal(deadline(now, 4, undefined, monday, true).state, "Gözlənilir");
});
