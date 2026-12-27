import assert from "node:assert/strict";
import { test } from "node:test";
import { arrangeMenu, defaultMenu, moveSection, readMenu, toggleSection } from "./profile-menu";
import { introduction, storefrontDefaults, storefrontListings, storefrontSections } from "./storefront";

const catalog = Array.from({ length: 48 }, (_, i) => ({
  id: String(i), slug: String(i), title: "Təlim " + i, image: "", age: "", location: "Bakı", price: i < 4 ? "" : "10 ₼",
}));
const flags = {
  intro: true, featured: true, education: true, membership: false, groups: false, discounts: false,
  portfolio: true, reviews: false, contact: true, gallery: false, posts: false,
};

test("menu and storefront settings are separate", () => {
  const { available } = storefrontSections(flags, defaultMenu);
  const menu = toggleSection(defaultMenu, "portfolio");
  const home = moveSection(defaultMenu, available, "featured", -1);
  assert.deepEqual(storefrontSections(flags, home).visible.map(row => row.id), ["featured","intro","portfolio","contact"]);
  assert.deepEqual(arrangeMenu([{ id: "home" }, { id: "portfolio" }], menu), [{ id: "home" }]);
});

test("filled sections of the page can be shown on the home page", () => {
  const extra = [{ id: "faq", label: "Suallar" }, { id: "jobs", label: "İş elanları" }];
  const { available } = storefrontSections(flags, defaultMenu, extra);
  assert.equal(available.some(row => row.id === "faq"), true);
  assert.equal(available.some(row => row.id === "jobs"), false);
});

test("membership defaults show benefits and keep the full package list inside membership", () => {
  const config = { ...flags, membership: true, education: false };
  const initial = storefrontDefaults(true, false);
  const visible = (settings: typeof initial) => storefrontSections(config, settings).visible.map(row => row.id);
  assert.deepEqual(visible(initial), ["intro","benefits","portfolio","contact"]);
  assert.ok(visible(toggleSection(initial, "featured")).includes("featured"));
});

test("only four current ads appear and no campaign repeats a featured selection", () => {
  const deals = catalog.slice(4,10);
  const auto = storefrontListings(catalog, deals, [], defaultMenu);
  assert.deepEqual(auto.featured.map(item => item.id), ["10","11","12","13"]);
  assert.equal(catalog.length, 48);
  const saved = readMenu(JSON.stringify({ ...defaultMenu, picks: ["7","8","7","missing","21","22","23"] }));
  const custom = storefrontListings(catalog, deals, [], saved);
  assert.deepEqual(custom.featured.map(item => item.id), ["7","8","21","22"]);
  assert.deepEqual(custom.discounts.map(item => item.id), ["4","5","6","9"]);
  assert.deepEqual(storefrontListings(catalog, [], [], defaultMenu, [21,7]).featured.map(item => item.id), ["21","7"]);
  assert.equal(storefrontListings([], [], [], saved).featured.length, 0);
});

test("a brief introduction respects sentence boundaries and safely shortens long paragraphs", () => {
  assert.equal(introduction("Birinci. İkinci! Üçüncü."), "Birinci. İkinci!");
  assert.equal(introduction("Xidmətlərimiz.\n\nDavamı."), "Xidmətlərimiz.");
  assert.equal(introduction(), "");
  assert.ok(introduction("təhsil ".repeat(90)).length <= 270);
});
