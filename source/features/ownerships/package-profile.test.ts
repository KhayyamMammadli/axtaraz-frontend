import assert from "node:assert/strict";
import test from "node:test";
import { packageQuotes, periods } from "./package-match";
import { hasBlock, profileForPlan } from "./package-profile";
import { emptyWork } from "./sector-portfolio";

const business = {
  status: "active", recommended: false, level: "start", id: 0, title: "Nümunə",
  address: "Bakı", latitude: 40, longitude: 49, work_days: ["1"],
  images_full: ["blob:gallery"], main_image_full: "blob:logo", cover_image_full: "blob:cover",
  subdomain: "numune", branches: [{ id: 1, title: "Filial", address: "Bakı", address_verified: true }],
};
const setup = { order: [], hidden: [], works: [{ ...emptyWork, title: "Layihə" }] };

test("the public preview uses the selected tier's features across all terms", () => {
  for (const days of periods) for (const plan of packageQuotes(days)) {
    const view = profileForPlan(business, plan.ids, setup);
    assert.equal(view.business.main_image_full, business.main_image_full);
    assert.equal(view.business.cover_image_full, business.cover_image_full);
    assert.equal(view.business.subdomain, plan.tier >= 4 ? business.subdomain : null);
    assert.equal(view.business.images_full?.length, Number(plan.tier >= 1));
    assert.equal(view.setup?.works?.length, Number(plan.tier >= 1));
    assert.equal(view.business.branches?.length, Number(plan.tier >= 2));
    assert.equal(hasBlock("team", plan.ids), plan.tier >= 2);
    assert.equal(hasBlock("branches", plan.ids), plan.tier >= 2);
  }
});

test("changing access to profile sections does not destroy draft data or affect the public business", () => {
  const pro = packageQuotes(30)[2];
  const stripped = { ids: new Set<number>() };
  const hidden = profileForPlan(business, stripped.ids, setup);
  assert.equal(hidden.business.latitude, null);
  assert.equal(hidden.business.address, null);
  assert.deepEqual(hidden.business.work_days, []);
  assert.deepEqual(hidden.business.images_full, []);
  assert.deepEqual(hidden.setup?.works, []);
  assert.equal(hasBlock("partners", stripped.ids), false);
  const restored = pro;
  const view = profileForPlan(business, restored.ids, setup);
  assert.equal(view.business.address, "Bakı");
  assert.equal(view.setup?.works?.[0].title, "Layihə");
  assert.deepEqual(view.business.images_full, ["blob:gallery"]);
  assert.ok(hasBlock("partners", restored.ids));
  assert.ok(hasBlock("partners"));
});
