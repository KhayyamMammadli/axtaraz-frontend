import assert from "node:assert/strict";
import { test } from "node:test";
import { discoveryFields, matchesDiscovery, withoutDiscoveryFilters } from "./discovery-filters";
import { parseFilters } from "./filter-url";

test("jobs combine explicit workplace, employment, languages and existing salary period", () => {
  for (const category of ["18", "46", "165", "166"]) {
    assert.equal(discoveryFields(category).filter(x => x.id === "salary_period").length, 1);
    const filters = parseFilters({
      category, adx_workplace: "hybrid", adx_employment: "internship,temporary",
      adx_job_language: "ru", adx_salary_period: "monthly",
    });
    const item = { title: "Təcrübəçi", description: "Hibrid iş rejimi. Rus və ingilis dilləri." };
    assert.ok(matchesDiscovery({ ...item, salaryPeriod: "monthly" }, filters), category);
    assert.ok(!matchesDiscovery({ ...item, salaryPeriod: "daily" }, filters));
    assert.ok(!matchesDiscovery({ ...item, salaryPeriod: "monthly", description: "Hibrid avtomobil. Rus dili" }, filters));
    assert.ok(!matchesDiscovery({ ...item, salaryPeriod: "monthly", title: "3 il iş təcrübəsi" }, filters));
    assert.ok(!matchesDiscovery({ ...item, salaryPeriod: "monthly", description: "Hibrid iş rejimi. Rus dili tələb olunmur." }, filters));
    assert.deepEqual(withoutDiscoveryFilters(filters).attrs, {});
  }
});

test("native distant availability stays unique on vacancies and CVs", () => {
  for (const category of ["165", "166"]) {
    assert.equal(parseFilters({ category, adx_workplace: "remote" }).attrs?.dx_workplace, undefined);
    const onsite = parseFilters({ category, adx_workplace: "onsite" });
    assert.ok(matchesDiscovery({ title: "İş formatı: ofis işi" }, onsite));
    assert.ok(!matchesDiscovery({ title: "Ofis meneceri" }, onsite));
  }
});

test("lost property matches status and object without confusing contact details", () => {
  for (const category of ["20", "48"]) {
    const filters = parseFilters({ category, adx_lost_status: "found", adx_lost_object: "plate,keys" });
    assert.ok(matchesDiscovery({ title: "Avtomobil qeydiyyat nişanı tapılıb" }, filters));
    assert.ok(matchesDiscovery({ title: "Açar tapılıb" }, filters));
    assert.ok(!matchesDiscovery({ title: "Avtomobil qeydiyyat nişanı itib" }, filters));
    assert.ok(!matchesDiscovery({ title: "Texpasport tapılıb" }, filters));
    const devices = parseFilters({ category, adx_lost_object: "electronics" });
    assert.ok(!matchesDiscovery({ title: "Pulqabı itib", description: "Telefon nömrəsi 050 000 00 00" }, devices));
  }
  assert.equal(parseFilters({ category: "116", adx_lost_object: "keys" }).attrs?.dx_lost_object, undefined);
});

test("pay periods recognize salary spelling and currency notation with other job filters", () => {
  for (const [period, description] of [
    ["monthly", "Qiymət aylıq əməkhaqqıdır."], ["daily", "Günlük əmək haqqı 55 manat"], ["hourly", "10 ₼ / saat"],
  ]) {
    const filters = parseFilters({ category: "46", adx_salary_period: period, adx_workplace: "onsite" });
    const item = { title: "Ofis işi", description };
    assert(matchesDiscovery(item, filters), description);
    assert(!matchesDiscovery({ ...item, title: "Ofis işi mümkün deyil" }, filters));
    assert(!matchesDiscovery({ ...item, salaryPeriod: period === "daily" ? "monthly" : "daily" }, filters));
  }
});
