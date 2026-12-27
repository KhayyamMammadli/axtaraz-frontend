import assert from "node:assert/strict";
import { test } from "node:test";
import { activitySections, courseInfo, defaultSector, isSector } from "./business-activity";
import { filterBusinessInventory } from "./business-inventory";
import { readMenu } from "./profile-menu";

test("sectors recognize trusted examples and reject invalid settings", () => {
  const category = { id: 4, title: "Xidmətlər" };
  assert.equal(defaultSector({ id: 6, subdomain: "aveoacademy", category }), "education");
  assert.equal(defaultSector({ id: 7, subdomain: "birlik", category }), "association");
  assert.equal(defaultSector({ id: 8, subdomain: "birlik", category }), "services");
  assert.equal(defaultSector({ id: 9, subdomain: "school", category: { id: 11, title: "Təhsil" } }), "education");
  assert.equal(isSector("__proto__"), false);
  const saved = { sector: "dining", order: ["catalog"], hidden: ["about"] };
  assert.deepEqual(readMenu(JSON.stringify(saved)), saved);
  assert.equal(readMenu(JSON.stringify({ ...saved, sector: "unknown" })).sector, undefined);
});

test("activity menus only offer sections with data for that business", () => {
  const options = { groups: true, trainers: true, team: false, catalog: true, birlik: false };
  assert.deepEqual(activitySections("education", options).map(item => item.id), ["catalog", "schedule", "trainers"]);
  assert.deepEqual(activitySections("association", options).map(item => item.id), ["catalog"]);
  assert.deepEqual(activitySections("association", { ...options, birlik: true, catalog: false }).map(item => item.id), ["membership", "events"]);
  assert.deepEqual(activitySections("dining", options), [{ id: "catalog", label: "Menyu" }]);
  assert.deepEqual(activitySections("education", { ...options, groups: false, trainers: false, catalog: false }), []);
});

test("programs can have multiple formats, and profile searches leave active dates intact", () => {
  const description = "<p>Sahə: İdarəetmə</p>Canlı təlim: 01.01.2027, 5 dərs. Təlimçi: Aydın Əliyev. Qiymət: 50 AZN<br/>Self-Study paketi: 20 AZN.";
  const info = courseInfo(description);
  assert.deepEqual(info, { field: "İdarəetmə", schedule: "01.01.2027, 5 dərs", trainer: "Aydın Əliyev", selfStudy: "20 AZN", interest: false });
  assert.equal(courseInfo("Yeni qrup üçün maraq toplanır.")?.interest, true);
  assert.equal(courseInfo("Təlimçi: Aydın Əliyev."), undefined);
  const item = { id: 1, id_slug: "test", title: "Proqram", price: 50, image: "", status: "active", description };
  const result = filterBusinessInventory([item, { ...item, id: 2, status: "expired" }], { page: 1, query: "dondurma" });
  assert.equal(result.items.length, 0);
  assert.deepEqual(result.courses, { 1: info });
});
