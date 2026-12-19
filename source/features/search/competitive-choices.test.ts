import assert from "node:assert/strict";
import { test } from "node:test";
import { electronicsInventory } from "./electronics-filters";
import { filtersToQuery, parseFilters, searchParamsRecord } from "./filter-url";
import { laptopGraphics, laptopProcessor, laptopProcessorLabel } from "./laptop-specs";
import { serviceInventory } from "./service-filters";
import { selectedTransportFilters, transportFilterOptions, transportMatches } from "./transport-filter-values";

test("vehicle details survive navigation and combine across groups", () => {
  const filters = parseFilters({
    category: "57", avehicle_drive_system: "awd", avehicle_paint: "original",
    avehicle_accident: "clean", avehicle_equipment: "parking,heating",
  });
  assert.deepEqual(filters.attrs, {
    vehicle_drive_system: ["awd"], vehicle_paint: ["original"], vehicle_accident: ["clean"],
    vehicle_equipment: ["parking", "heating"],
  });
  const query = new URLSearchParams(filtersToQuery(new URLSearchParams(), filters));
  assert.deepEqual(parseFilters(searchParamsRecord(query)), filters);
  const selected = selectedTransportFilters(filters);
  const car = { title: "Toyota AWD", description: "Vuruğu yoxdur. Rənglənməyib. Park radarı, lyuk." };
  assert(transportMatches(car, selected));
  assert(!transportMatches({ ...car, description: car.description + " Qəzaya düşüb." }, selected));
  assert(!transportMatches({ ...car, description: car.description + " Kapot boyanıb." }, selected));
  assert(!transportMatches({ ...car, description: car.description + " Park radarı işləmir." }, selected));
  const equipment = transportFilterOptions("57", [car]).vehicle_equipment;
  assert.deepEqual(equipment?.filter(option => option.count).map(option => option.value).sort(), ["parking", "sunroof"]);
});

test("explicit AWD or 4WD remains compatible with Tam, without guessing from generic or conflicting values", () => {
  const query = (key: string, value: string) => selectedTransportFilters({ categoryId: "57", attrs: { [key]: [value] } });
  const generic = query("19", "54987");
  const awd = query("vehicle_drive_system", "awd");
  const fourWD = query("vehicle_drive_system", "4wd");
  for (const title of ["Tam ötürücü", "4x4", "4WD", "AWD"]) assert(transportMatches({ title }, generic));
  for (const title of ["Tam ötürücü", "4x4", "AWD və 4WD", "AWD deyil"]) {
    assert(!transportMatches({ title }, awd));
    assert(!transportMatches({ title }, fourWD));
  }
  assert(transportMatches({ title: "Toyota", formFieldValues: { 19: "AWD" } }, awd));
  assert(transportMatches({ title: "Toyota 4WD" }, fourWD));
  assert(!transportMatches({ title: "Toyota AWD", formFieldValues: { 19: "54986" } }, awd));
});

test("course subjects, attendance and class size are independent and based on actual text", () => {
  const courses = serviceInventory(parseFilters({ category: "94", asrv_type: "projects" }));
  // AveoAcademy's PMP® programme (an announcement of the API now)
  const programmes = [{ title: "PMP® Hazırlığı", description: "PMP® imtahanına hazırlıq. Sahə: Project Management" }];
  assert(courses.matches(programmes[0]));
  assert(courses.options(programmes).srv_type?.some(option => option.value === "certification" && option.count > 0));
  const lessons = serviceInventory(parseFilters({ category: "94", asrv_type: "languages", asrv_format: "individual", asrv_channel: "online" }));
  assert(lessons.matches({ title: "Alman dili", description: "Onlayn fərdi və qrup dərsləri" }));
  assert(!lessons.matches({ title: "Alman dili", description: "Fərdi dərs. Onlayn qeydiyyat." }));
  assert(!lessons.matches({ title: "İngilis dili", description: "Fərdi dərs. Onlayn dərs yoxdur." }));
  const cleaning = serviceInventory(parseFilters({ category: "97", asrv_type: "dry" }));
  assert(cleaning.matches({ title: "Quru təmizləmə" }));
  assert(!cleaning.matches({ title: "Mənzil təmizliyi", description: "Quru təmizləmə edilmir." }));
});

test("laptop AMD families and graphics require explicit, unambiguous evidence", () => {
  const inventory = electronicsInventory(parseFilters({ category: "69", ael_cpu: "amd-athlon", ael_gpu: "amd-radeon-hd-6490m" }), []);
  assert(inventory.matches({ title: "AMD Athlon", description: "AMD Radeon HD 6490M" }));
  assert(!inventory.matches({ title: "AMD Athlon", description: "AMD Radeon 680M" }));
  const spec = (title: string, description = "") => ({ title, description });
  assert.deepEqual(laptopProcessor(spec("amd a10-9600p")), ["AMD A10"]);
  assert.deepEqual(laptopProcessor(spec("athlon silver 3050u")), ["AMD Athlon"]);
  assert.equal(laptopProcessorLabel("AMD Athlon"), "AMD Athlon");
  assert.deepEqual(laptopProcessor(spec("model a4")), []);
  assert.deepEqual(laptopProcessor(spec("amd a10", "ryzen 5")), []);
  assert.deepEqual(laptopGraphics(spec("radeon 680m")), ["AMD Radeon 680M"]);
  assert.deepEqual(laptopGraphics(spec("amd radeon hd 6490m")), ["AMD Radeon HD 6490M"]);
  assert.deepEqual(laptopGraphics(spec("radeon pro wx 3200")), ["AMD Radeon Pro WX 3200"]);
  assert.deepEqual(laptopGraphics(spec("radeon pro 555x", "rtx 4050")), []);
  assert.deepEqual(laptopGraphics(spec("radeon 680m deyil")), []);
});
