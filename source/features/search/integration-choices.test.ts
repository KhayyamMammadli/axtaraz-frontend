import assert from "node:assert/strict";
import test from "node:test";
import { parseFilters, filtersToQuery, searchParamsRecord } from "./filter-url";
import { propertyMatches, selectedPropertyFilters } from "./property-filter-values";
import { getPropertyFilterFields } from "./property-filter-fields";
import { matchesDiscovery } from "./discovery-filters";
import { matchesLostItem } from "./lost-item-filters";
import { readServiceSlots } from "./service-slots";
import { serviceInventory } from "./service-filters";
import { electronicsInventory } from "./electronics-filters";
import { availableChoices, pruneDependentFilters, toggleFilterValue } from "../filters/filter-selection";

test("apartment condition works with either building type and no building choice", () => {
  for (const block of ["", "3849", "3850"]) {
    const category = "79";
    const fields = getPropertyFilterFields(category);
    assert.deepEqual(fields.find(f => f.kind === "repair")?.options, { renovated: "Təmirli", unrenovated: "Təmirsiz" });
    const query = (key: string) => parseFilters({ category, a71: block, arepair: key });
    const matches = (description: string, filters: ReturnType<typeof parseFilters>) => propertyMatches({
      title: "Mənzil", description, price: "", location: "", id: "1", slug: "1", image: "", age: "",
      formFieldValues: block ? { 71: block } : {},
    }, selectedPropertyFilters(filters));
    assert(matches("Köhnə təmirli", query("renovated")));
    assert(matches("Təmirsiz", query("unrenovated")));
    assert(!matches("Yeni tikili", query("renovated")));
    assert(!matches("Təmirə ehtiyacı var", query("unrenovated")));
    for (const [legacy, description, other] of [["fresh", "Yeni təmirli", "Köhnə təmirli"], ["plaster", "Suvaqlı", "Təmirsiz"]]) {
      const parsed = parseFilters({ category, a71: block, adx_apartment_finish: legacy });
      assert(matches(description, parsed));
      assert(!matches(other, parsed));
      assert.deepEqual(parseFilters(searchParamsRecord(new URLSearchParams(filtersToQuery(new URLSearchParams(), parsed)))), parsed);
    }
  }
});

test("tapping the selected repair option clears the dependent finish only", () => {
  const repair = { key: "arepair", label: "Təmir", options: ["renovated", "unrenovated"] };
  const finish = { key: "afinish", label: "Dəqiqləşdir", options: ["fresh", "plaster"], visibleWhen: { key: "arepair" } };
  for (const [choice, detail] of [["renovated", "fresh"], ["unrenovated", "plaster"]]) {
    const before = { a71: ["3849"], arepair: [choice], afinish: [detail] };
    const toggled = toggleFilterValue(before, repair, choice);
    const [next] = pruneDependentFilters([repair, finish], toggled, {}, repair.key);
    assert.deepEqual(next, { a71: ["3849"] });
  }
});

test("clearing repair does not restore a hidden finish or reset the building", () => {
  const building = { category: "79", a71: "3849" };
  assert.deepEqual(parseFilters({ ...building, afinish: "fresh" }), parseFilters(building));
  assert.deepEqual(parseFilters({ ...building, afinish: "plaster" }), parseFilters(building));
});

test("F133 only declared, future, available intervals with timezone match", () => {
  const valid = { starts_at: "2099-04-22T10:00:00+04:00", ends_at: "2099-04-22T12:00:00+04:00", available: true };
  const slots = readServiceSlots([valid, { ...valid, available: false }, { ...valid, starts_at: "2099-04-22T09:00" }]);
  assert.equal(slots?.length, 1);
  const row = { title: "Gecə dayə xidməti", serviceSlots: slots };
  const [entry] = serviceInventory({categoryId:"104"}).options([row]).srv_slot!;
  assert.match(entry.label, /10:00.*12:00/);
  const selected = serviceInventory(parseFilters({category:"104", asrv_slot:entry.value, asrv_type:"child"}));
  assert(selected.matches(row));
  assert(!selected.matches({ ...row, serviceSlots: [] }));
  assert(!selected.matches({ title: row.title }));
});

test("F134 F135 verified salary and reward flags override contradictory copy", () => {
  assert(!matchesDiscovery({ title:"Günlük maaş 50 AZN", salaryPeriod:"monthly" }, parseFilters({category:"165",adx_salary_period:"daily"})));
  assert(!matchesLostItem({title:"Mükafat var",rewardEnabled:false},{lost_reward:["offered"]}));
  assert(matchesLostItem({title:"Açar",rewardEnabled:true},{lost_reward:["offered"]}));
});

test("F129 no fictitious RAM and storage pairing across models", () => {
  const data = electronicsInventory({categoryId:"65"}, []).options([
    { title:"Samsung Galaxy S24 8/128 GB" }, { title:"Samsung Galaxy S24 12/256 GB" }, {title:"Samsung Galaxy S25 12/128 GB"},
  ]);
  const field = { key:"ael_ram", label:"RAM", options:data.el_ram.map(x=>x.value),
    dependencies:[{key:"ael_model",choices:{},matchRequired:true}], combinations:Object.fromEntries(data.el_ram.map(x=>[x.value,x.combinations!])) };
  const values = {ael_model:["galaxy-s24"],ael_storage:["128-gb"]};
  assert.deepEqual(availableChoices(field,values), ["8-gb"]);
  assert.deepEqual(pruneDependentFilters([field],{...values,ael_ram:["12-gb"]},{},"ael_storage")[0],values);
});

test("F133 service slots cannot roll over into a different day by date normalization", () => {
  const slot = { available: true, starts_at: "2027-02-29T10:00Z", ends_at: "2027-03-02T10:00Z" };
  assert.deepEqual(readServiceSlots([slot, { ...slot, starts_at: "2027-02-28T24:00Z" }]), []);
});
