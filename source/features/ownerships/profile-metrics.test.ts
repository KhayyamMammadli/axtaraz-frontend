import { test } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { contactRate, ownerProfileStats, useProfileMetrics } from "./profile-metrics";

function render(profile: Parameters<typeof useProfileMetrics>[0]) {
  function Probe() {
    const metrics = useProfileMetrics(profile);
    return [metrics.views ?? "-", metrics.reveals, metrics.clicks].join("/");
  }
  return renderToStaticMarkup(createElement(Probe));
}

test("public profiles show only valid server totals, with no device activity", () => {
  assert.equal(render({ id: 17, profile_views: 0 }), "0/0/0");
  assert.equal(render({ id: 17, profile_views: 27 }), "27/0/0");
  for (const profile_views of [null, undefined, -1, 0.4, Infinity, NaN]) {
    assert.equal(render({ id: 17, profile_views }), "-/0/0");
  }
  assert.equal(render({ id: -1, profile_views: 17 }), "-/0/0");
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
    const metrics = useProfileMetrics({ id, profile_views: 7, products_views_sum: aggregate }, 20);
    return [metrics.views, metrics.listingViews, metrics.totalViews].join("/");
  }
  assert.equal(renderToStaticMarkup(createElement(Probe, { id: 1 })), "7/20/27");
  assert.equal(renderToStaticMarkup(createElement(Probe, { id: 1, aggregate: 0 })), "7/0/7");
  assert.equal(renderToStaticMarkup(createElement(Probe, { id: -1, aggregate: 10 })), "//");
});
