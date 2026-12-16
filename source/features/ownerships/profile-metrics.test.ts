import { test } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { bakuDay, periodCounts, contactRate, emptyProfileCounts, incrementDemoCounts, ownerProfileStats, useProfileMetrics } from "./profile-metrics";

function render(profile: Parameters<typeof useProfileMetrics>[0]) {
  function Probe() {
    const metrics = useProfileMetrics(profile);
    return [metrics.local, metrics.views ?? "-", metrics.reveals, metrics.clicks].join("/");
  }
  return renderToStaticMarkup(createElement(Probe));
}

test("public profiles show only valid server totals, with no device activity", () => {
  assert.equal(render({ id: 17, profile_views: 0 }), "false/0/0/0");
  assert.equal(render({ id: 17, profile_views: 27, localProfile: { slug: "aveo-academy" } }), "false/27/0/0");
  for (const profile_views of [null, undefined, -1, 0.4, Infinity, NaN]) {
    assert.equal(render({ id: 17, profile_views }), "false/-/0/0");
  }
  assert.equal(render({ id: -1, profile_views: 17, localProfile: { slug: "other" } }), "false/-/0/0");
  assert.equal(render({ id: -1, profile_views: 17, localProfile: { slug: "aveo-academy" } }),
    (process.env.NODE_ENV === "development") + "/-/0/0");
});

test("demo counters stay separate and discard other fields from browser storage", () => {
  let raw = '{"clicks":2,"reveals":-2,"views":"9","extra":"ignore"}';
  const storage = { getItem: () => raw, setItem: (_: string, value: string) => { raw = value; } };
  assert.deepEqual(incrementDemoCounts(storage, "view"), { ...emptyProfileCounts, views: 1, reveals: 0, clicks: 2 });
  incrementDemoCounts(storage, "reveal");
  incrementDemoCounts(storage, "click");
  assert.deepEqual(JSON.parse(raw), { ...emptyProfileCounts, views: 1, reveals: 1, clicks: 3, contactVisits: 1 });
});

test("malformed or unavailable demo storage doesn't interrupt the contact flow", () => {
  const storage = { getItem: () => "{", setItem: () => { throw new Error("unavailable"); } };
  const current = incrementDemoCounts(storage, "view");
  assert.deepEqual(incrementDemoCounts(undefined, "reveal", current), { ...emptyProfileCounts, views: 1, reveals: 1, clicks: 0 });
  const stale = { ...storage, getItem: () => '{"views":0}' };
  assert.deepEqual(incrementDemoCounts(stale, "click", current), { ...emptyProfileCounts, views: 1, reveals: 0, clicks: 1, contactVisits: 1 });
});

test("only contact actions count once towards conversion per visit, even if the user retries", () => {
  const visit = {};
  let totals = incrementDemoCounts(undefined, "view");
  for (const action of ["reveal", "social", "website", "download", "scan", "scan"] as const) {
    totals = incrementDemoCounts(undefined, action, totals, visit);
  }
  assert.equal(totals.scans, 1);
  assert.equal(totals.contactVisits, 0);
  for (const action of ["click", "click", "message", "whatsapp", "email"] as const) {
    totals = incrementDemoCounts(undefined, action, totals, visit);
  }
  assert.equal(totals.clicks, 2);
  assert.equal(totals.messages, 1);
  assert.equal(totals.whatsapp, 1);
  assert.equal(totals.emails, 1);
  assert.equal(totals.contactVisits, 1);
  const next = incrementDemoCounts(undefined, "view", totals);
  assert.equal(contactRate(next.contactVisits, next.views), "50%");
  assert.equal(incrementDemoCounts(undefined, "email", next, {}).contactVisits, 2);
});

test("owner stats distinguish visitors from visits, with no derived calls or inferred rates", () => {
  assert.equal(contactRate(0, 0), null);
  assert.equal(contactRate(0, 8), "0%");
  assert.equal(contactRate(3, 2), null);
  assert.equal(contactRate(2.5, 10), null);
  assert.equal(contactRate(undefined, 8), null);
  const input = { profile_views: 8, phone_clicks: 15, profile_contact_visits: 4,
    profile_unique_visitors: 5, profile_contact_visitors: 3 };
  const result = ownerProfileStats(input);
  assert.equal(result.visitors, "60%");
  assert.equal(result.visits, "50%");
  assert.equal(result.hasValue("connected_calls"), false);
  const bad = ownerProfileStats({phone_clicks: 15, profile_contact_visits: 8,
    profile_views: -1, email_clicks: Infinity, whatsapp_clicks: 0.5});
  assert.equal(bad.visits, null);
  assert.equal(bad.hasValue("phone_clicks"), true);
  assert.equal(bad.hasValue("email_clicks"), false);
  assert.equal(bad.hasValue("whatsapp_clicks"), false);
});

test("the public heading can combine views while conversion keeps profile visits as its denominator", () => {
  function Probe({ id, aggregate }: { id: number; aggregate?: number }) {
    const metrics = useProfileMetrics({ id, profile_views: 7, products_views_sum: aggregate }, false, 20);
    return [metrics.views, metrics.listingViews, metrics.totalViews].join("/");
  }
  assert.equal(renderToStaticMarkup(createElement(Probe, { id: 1 })), "7/20/27");
  assert.equal(renderToStaticMarkup(createElement(Probe, { id: 1, aggregate: 0 })), "7/0/7");
  assert.equal(renderToStaticMarkup(createElement(Probe, { id: -1, aggregate: 10 })), "//");
});

test("Baku dates and previous periods keep unknown historical clicks out", () => {
  const day = bakuDay(new Date("2026-12-16T19:59:59Z"));
  assert.equal(bakuDay(new Date("2026-12-16T20:00:00Z")), day + 1);
  const recent = { [day]: { ...emptyProfileCounts, views: 5 }, [day - 6]: { ...emptyProfileCounts, views: 7 } };
  assert.equal(periodCounts(recent, 7, day).previous, undefined);
  const report = periodCounts({ ...recent, [day - 7]: { ...emptyProfileCounts, views: 3 },
    [day - 13]: { ...emptyProfileCounts, views: 1 }, [day - 14]: { ...emptyProfileCounts, views: 8 } }, 7, day);
  assert.equal(report.totals.views, 12);
  assert.equal(report.previous?.views, 4);
  assert.equal(periodCounts({}, 7, day).first, Infinity);
});

test("network actions preserve old totals and never stand in for a direct message", () => {
  let counters = { ...emptyProfileCounts, social: 3 };
  for (const name of ["Instagram", "Instagram", "Facebook", "LinkedIn", "TikTok", "YouTube", "X", "follow"] as const) {
    counters = incrementDemoCounts(undefined, name, counters);
  }
  assert.equal(counters.instagram, 2);
  assert.equal(counters.social, 10);
  assert.equal(counters.contactVisits, 0);
  const telegram = incrementDemoCounts(undefined, "telegram", counters);
  assert.equal(telegram.messages, 0);
  assert.equal(telegram.contactVisits, 1);
});
