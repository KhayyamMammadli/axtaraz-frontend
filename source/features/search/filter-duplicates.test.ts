import assert from "node:assert/strict";
import { test } from "node:test";
import { distinguishColorFacets } from "@/features/filters/filter-selection";
import type { Listing } from "@/features/listings/data";
import type { SearchFacet } from "./api";
import { catalogFilters } from "./catalog-filters";
import { normalizeCatalogText } from "./catalog-option-matching";
import { discoveryFields, matchesDiscovery } from "./discovery-filters";
import { getElectronicsFilterFields } from "./electronics-filters";
import { filtersToQuery, parseFilters, searchParamsRecord } from "./filter-url";
import { getPropertyFilterFields } from "./property-filter-fields";
import { propertyMatches, selectedPropertyFilters } from "./property-filter-values";
import { propertyRecord } from "./property-record";
import { recoveryOptions } from "./search-recovery";
import { getServiceFilterFields } from "./service-filters";
import { getTransportFilterFields } from "./transport-filter-fields";
import { LOST_ITEMS } from "./catalog-scope";
import { lostItemFields } from "./lost-item-filters";

test("each category has unique normalized filter names across frontend definitions", () => {
  for (let n = 0; n <= 1000; n++) {
    const category = n ? String(n) : undefined;
    const controls = [...getPropertyFilterFields(category), ...getTransportFilterFields(category),
      ...getElectronicsFilterFields(category), ...getServiceFilterFields(category), ...discoveryFields(category),
      ...(category === LOST_ITEMS ? lostItemFields : [])];
    const labels = controls.map(field => normalizeCatalogText(field.label).replace("senedin ", "sened ").replace("veziyyeti", "veziyyet"));
    assert.deepEqual(labels, [...new Set(labels)], "Category " + category);
  }
  const apartment = getPropertyFilterFields("79");
  assert.deepEqual(apartment.filter(field => field.kind === "document").map(field => field.id), ["document_type"]);
  assert.deepEqual(apartment.find(field => field.kind === "deed")?.options, { yes: "Var", no: "Yoxdur" });
});

test("old and new apartment links merge only valid alternatives and remain clearable as a single filter", () => {
  const query = new URLSearchParams("category=79&adx_apartment_document=contract,technical&adocument_type=deed,contract&adx_apartment_document=municipal&adeed=yes&location=Bakı");
  const filters = parseFilters(searchParamsRecord(query));
  assert.deepEqual(filters.attrs, { document_type: ["deed", "contract", "technical", "municipal"], deed: ["yes"] });
  const serial = new URLSearchParams(filtersToQuery(query, filters));
  assert.equal(serial.has("adx_apartment_document"), false);
  assert.deepEqual(parseFilters(searchParamsRecord(serial)), filters);
  assert.equal(serial.get("location"), "Bakı");
  const recoveries = recoveryOptions(query);
  const remove = recoveries.filter(x => x.label === "Sənəd növü");
  const withoutCity = recoveries.find(x => x.label === "Bölgə");
  assert(withoutCity);
  assert.deepEqual(new URLSearchParams(withoutCity.query).getAll("adocument_type"), ["deed,contract,technical,municipal"]);
  assert.equal(remove.length, 1);
  const cleared = parseFilters(searchParamsRecord(new URLSearchParams(remove[0].query)));
  assert.deepEqual(cleared.attrs, { deed: ["yes"] });
  assert.deepEqual(parseFilters({ category: "79", adx_apartment_document: "deed,fake" }).attrs, {});
  assert.deepEqual(parseFilters({ category: "83", adx_apartment_document: "contract" }).attrs, {});
});

const apartment: Listing = { title: "Mənzil satılır", id: "1", slug: "one", price: "", image: "", location: "Bakı", age: "", adType: "offer" };
function accepts(description: string, document: string, property?: Listing["property"]) {
  const filters = parseFilters({ category: "79", adx_apartment_document: document });
  return propertyMatches({ ...apartment, property, description }, selectedPropertyFilters(filters));
}

test("apartment documents keep legacy synonyms, resolve multiple evidence and respect authoritative records", () => {
  assert(accepts("MTK müqaviləsi", "contract"));
  assert(accepts("Texniki pasportlu mənzil", "technical"));
  assert(accepts("Bələdiyyənin qərarı", "municipal"));
  assert(accepts("Çıxarış var, texniki pasportu mövcuddur", "technical"));
  assert(accepts("Müqavilə və texniki pasport var", "contract"));
  assert(!accepts("Müqavilə yoxdur", "contract"));
  assert(!accepts("Müqavilə bağlanacaq", "contract"));
  assert(!accepts("Bələdiyyə sənədi yoxdur", "municipal"));
  assert(!accepts("Müqavilə", "contract", propertyRecord({ document_type: "technical" })));
  assert(accepts("", "technical", propertyRecord({ document_type: "technical" })));
  const garage = parseFilters({ category: "83", adx_garage_document: "municipal" });
  assert.deepEqual(garage.attrs, { dx_garage_document: ["municipal"] });
  assert(matchesDiscovery({ title: "Qaraj, bələdiyyə sənədi" }, garage));
  assert(!matchesDiscovery({ title: "Qaraj, müqavilə" }, garage));
});

test("overlapping color labels distinguish index keys while keeping the original options and links", () => {
  const palette: SearchFacet = { id: 1, kind: "color", title: "Rəng", options: [{ label:"#000000", value:"#000000", count:4 }] };
  const phone: SearchFacet = { id: 42, kind: "options", title: "Rəng", options: [{ label:"Qara", value:"Qara", count:1 }] };
  assert.deepEqual(distinguishColorFacets([palette]), [palette]);
  const combined = distinguishColorFacets([palette, phone]);
  assert.deepEqual(combined.map(field => field.title), ["Ümumi rəng", "Telefonun rəngi"]);
  assert.deepEqual(combined.map(field => field.options), [palette.options, phone.options]);
  const filters = parseFilters({ category: "2", a1:"#000000", a42:"Qara" });
  assert.deepEqual(filters.attrs, { 1:["#000000"], 42:["Qara"] });
  assert.deepEqual(parseFilters(searchParamsRecord(new URLSearchParams(filtersToQuery(new URLSearchParams(), filters)))), filters);
});

test("dating and ticket fields retain independent choices without duplicating the generic ad intent", () => {
  for (const [category, id, name] of [["135", 123, "Kim kimi axtarır?"], ["136", 126, "Tədbir və səyahət növü"]] as const) {
    const [control] = catalogFilters(category, [{
      id, title: "Elan növü", type: "select", required: true, placeholder: null, min: null, max: null,
      options: [{ index: "9", value: "Nümunə", disabled: false }],
    }]);
    assert.equal(control.label, name);
    assert.equal(control.id, "form_" + id);
    assert.deepEqual(control.options, { 9: "Nümunə" });
    for (const key of [String(id), control.id]) {
      const filters = parseFilters({ category, type: "wanted", ["a" + key]: "9" });
      assert.deepEqual(filters.attrs?.[key], ["9"]);
      assert.deepEqual(filters.adTypes, ["wanted"]);
    }
  }
});
