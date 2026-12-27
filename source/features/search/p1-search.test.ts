import assert from "node:assert/strict";
import { recoveryOptions } from "./search-recovery";
import { bestRecovery } from "./recovery-counts";
import { test } from "node:test";
import { orderedDrawerFields } from "@/features/filters/filter-selection";
import { searchByPhoto } from "@/features/image-search/search";
import { imageProblem, photoContext, retryPhotoCriterion } from "@/features/image-search/photo-options";
import { discoveryFields, matchesDiscovery } from "./discovery-filters";
import { electronicsInventory } from "./electronics-filters";
import { filtersToQuery, parseFilters, searchParamsRecord } from "./filter-url";
import { matchesLostItem } from "./lost-item-filters";
import { placeMatch, metroLine } from "./place-search";
import { numberMask, filterSummary } from "./result-summary";
import { wheelMeasurements } from "./wheel-measurements";

test("F095/F101/F373: reject bad files and preserve the rest of a photo query", () => {
  assert.match(imageProblem({ type: "image/png", size: 0 }), /boş/);
  assert.match(imageProblem({ type: "IMAGE/SVG+XML; charset=utf-8", size: 12 }), /JPG/);
  assert.equal(imageProblem({ type: "image/jpeg", size: 12 }), "");
  assert.match(imageProblem({ type: "text/plain", size: 12 }), /JPG/);
  assert.match(imageProblem({ type: "image/png", size: 21 * 1024 * 1024 }), /20 MB/);
  const params = new URLSearchParams("photo=t&match=74&category=79&location=Baki&price_to=500&a69=3724&page=3");
  assert.equal(photoContext(params).toString(), "category=79&location=Baki&price_to=500&a69=3724");
  assert.equal(photoContext(params, true).toString(), "location=Baki&price_to=500");
});

test("F102/F115: four primary controls keep dependent children and query ordering is stable", () => {
  const fields = ["brand", "model", "price", "year", "mileage", "fuel"].map(key =>
    ({ key, label: key, options: [], visibleWhen: key === "model" ? { key: "brand" } : undefined }));
  assert.deepEqual([...orderedDrawerFields(fields, fields.map(field => field.key), 4).secondary], ["fuel"]);
  assert.equal(filtersToQuery(new URLSearchParams("title=hello&location=Baki"), {}),
    filtersToQuery(new URLSearchParams("location=Baki&title=hello"), {}));
});

test("F116/F378: Baku metro interchange and Azerbaijani accent folding", () => {
  assert.equal(metroLine("Memar Əcəmi"), "Yaşıl və bənövşəyi xətlər");
  assert.equal(metroLine("İçərişəhər"), "Qırmızı xətt");
  assert.equal(placeMatch("Elmlər Akademiyası", "  elmler    aka ")?.match, "Elmlər Aka");
  assert.equal(placeMatch("Şəki", "Bakı"), null);
});

test("F118/F124/F126/F128: summaries keep distinct intents and blank positions", () => {
  assert.equal(filterSummary(parseFilters({category: "79", aproperty_intent: "wanted", a69: "3724"})), "Kirayə üçün mənzil axtaranlar");
  assert.equal(filterSummary({ categoryId: "57", attrs: { 15: ["1", "2"], 17: ["3"] } }), "Yanacaq növü (2) · Sürətlər qutusu (1)");
  assert.equal(numberMask({ registrationPlate: { region: "90", firstLetter: "", secondLetter: "T", serial: "44" } }), "90 –T 44–");
  assert.equal(numberMask({ mobileNumber: { prefix: "50", digits: "1??2?34" } }), "050 1–– 2– 34");
});

test("F125/F130: wheel and laptop identifiers reflect the exact specifications", () => {
  assert.deepEqual(wheelMeasurements("205/55 R16").sizes[0].tyre, { width:"205", profile:"55" });
  const devices = electronicsInventory({categoryId:"69"}, []);
  const data = devices.options([{ title: "Intel Core i7-1260P", adType: "offer" }]);
  assert.equal(data.el_cpucode[0].label, "i7-1260P");
  assert.deepEqual(parseFilters({category:"69", ael_cpucode:"i7-1260p"}).attrs?.el_cpucode, ["i7-1260p"]);
});

test("F129: phone storage and RAM depend on real model observations", () => {
  const devices = electronicsInventory({categoryId:"65"}, []);
  const data = devices.options([{ title:"Samsung Galaxy S23 8/128 GB", adType:"offer" }, {title:"Apple iPhone 15 256 GB",adType:"offer"}]);
  assert.equal(data.el_storage.length,2);
  assert.notDeepEqual(data.el_storage[0].modelValues, data.el_storage[1].modelValues);
  assert(data.el_storage.every(entry => entry.modelValues?.length === 1));
});

test("F134/F135: salary period and unstated reward are never inferred from unrelated values", () => {
  const salary = parseFilters({ category: "165", adx_salary_period: "daily" });
  assert.equal(matchesDiscovery({ title: "Günlük maaş 55 AZN" }, salary), true);
  assert.equal(matchesDiscovery({ title: "Aylıq maaş 700 AZN" }, salary), false);
  for (const [title, expected] of [["Açarlar", "unknown"], ["Mükafat yoxdur","none"], ["Mükafat verilir", "offered"]]) {
    assert.deepEqual(["none", "offered", "unknown"].filter(value => matchesLostItem({title}, {lost_reward:[value]})), [expected]);
  }
});

test("F377: retry only a rejected photo facet once and respect cancellation", async () => {
  let reads = 0;
  let facets = 0;
  const result = await Promise.all([
    retryPhotoCriterion(async () => ++reads),
    retryPhotoCriterion(async () => { if (++facets === 1) throw Error("offline"); return facets; }),
  ]);
  assert.deepEqual(result, [1, 2]);
  let aborted = 0;
  await assert.rejects(retryPhotoCriterion(async () => { aborted++; throw new DOMException("stop", "AbortError"); }));
  assert.equal(aborted, 1);
});

test("F106/F107/F115: recovery clears dependent values before sharing and ignores stale fields", () => {
  const query = new URLSearchParams("category=65&ael_brand=apple&ael_model=iphone-15&afloor_position=middle&title=telefon&sort=cheap&page=8");
  const choices = recoveryOptions(query);
  assert.equal(choices.length, 2);
  const next = new URLSearchParams(choices.find(option => option.label === "Marka")?.query);
  assert.equal(next.toString(), "category=65&sort=cheap&title=telefon");
  assert.equal(query.get("page"), "8");
  const rental = recoveryOptions(new URLSearchParams("category=79&a69=3724&a70=daily&afurnished=yes"));
  assert.equal(rental.find(item => !new URLSearchParams(item.query).has("a69"))?.query, "category=79");
});

test("F107/F134/F135: zero-result links name the actual field across categories", () => {
  const labels = (query: string) => recoveryOptions(new URLSearchParams(query)).map(item => item.label);
  assert.deepEqual(labels("category=165&price_from=200&price_to=500"), ["Minimum maaş", "Maksimum maaş"]);
  assert.deepEqual(labels("category=116&alost_reward=offered"), ["Mükafat"]);
  assert.ok(!labels("category=104&asrv_type=child&asrv_schedule=night").includes("Seçilmiş filtr"));
  assert.deepEqual(labels("category=165&adx_salary_period=daily"), ["Maaş dövrü"]);
});

test("F104: stale or malformed count responses cannot become the suggested recovery", async () => {
  const controller = new AbortController();
  const choices = recoveryOptions(new URLSearchParams("category=65&price_from=50&price_to=100"));
  assert.equal(await bestRecovery(choices, async () => -1, controller.signal), undefined);
  const pending = bestRecovery(choices, async () => 4, controller.signal);
  controller.abort();
  assert.equal(await pending, undefined);
});

test("F107: empty results reuse the drawer's labels for both form keys and indexed links", () => {
  for (const query of ["aform_94=3932", "a94=3932", "atext_95=Don"]) {
    const choices = recoveryOptions(new URLSearchParams("category=111&" + query), [
      { id: "form_94", native: 94, label: "Kim üçün", kind: "choice", options: { 3932: "Qadın" } },
      { id: "text_95", native: 95, label: "Geyim növü", kind: "text", options: {} },
    ]);
    assert.deepEqual(choices, [{ label: query.includes("95") ? "Geyim növü" : "Kim üçün", query: "category=111" }]);
  }
});

test("F106/F107/F115: every discovery filter resets without losing category, search text or sort", () => {
  for (let id = 0; id <= 166; id++) {
    for (const field of discoveryFields(String(id))) {
      const key = (field.measure ? "rdx_" : "adx_") + field.id;
      const params = new URLSearchParams({ title: "axtarış", sort: "cheap" });
      if (id) params.set("category", String(id));
      params.sort();
      const expected = params.toString();
      params.set("page", "2");
      params.set(key, field.measure ? "1~4" : Object.keys(field.choices!)[0]);
      const label = id === 110 && key === "adx_topic" ? "Xidmətin növü" : field.label;
      assert.deepEqual(recoveryOptions(params), [{ label, query: expected }], id + "/" + key);
      params.set(key, "invalid-option");
      assert.deepEqual(recoveryOptions(params), [], id + "/" + key);
    }
  }
});

test("Repeated filter keys preserve insertion order and never read inherited properties", () => {
  const params = new URLSearchParams("title=JBL&__proto__=1&__proto__=2");
  const values = Array.from({ length: 1000 }, (_, index) => String(index));
  for (const value of values) params.append("a15", value);
  const record = searchParamsRecord(params);
  assert.equal(Object.getPrototypeOf(record), null);
  assert.deepEqual(record.__proto__, ["1", "2"]);
  assert.equal(record.title, "JBL");
  assert.deepEqual(record.a15, values);
});

test("A cancelled photo search never starts decoding or uploading the file", async () => {
  const controller = new AbortController();
  controller.abort();
  const photo = new File(["test"], "sample.jpg", { type: "image/jpeg" });
  await assert.rejects(searchByPhoto(photo, controller.signal), { name: "AbortError" });
});
