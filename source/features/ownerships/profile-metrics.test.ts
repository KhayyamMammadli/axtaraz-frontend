import { test } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { useProfileMetrics } from "./profile-metrics";

function render(profile: Parameters<typeof useProfileMetrics>[0]) {
  function Probe() {
    const metrics = useProfileMetrics(profile);
    return String(metrics.views ?? "-");
  }
  return renderToStaticMarkup(createElement(Probe));
}

test("public profiles show only valid server totals", () => {
  assert.equal(render({ id: 17, profile_views: 0 }), "0");
  assert.equal(render({ id: 17, profile_views: 27 }), "27");
  for (const profile_views of [null, undefined, -1, 0.4, Infinity, NaN]) {
    assert.equal(render({ id: 17, profile_views }), "-");
  }
  assert.equal(render({ id: -1, profile_views: 17 }), "-");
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
