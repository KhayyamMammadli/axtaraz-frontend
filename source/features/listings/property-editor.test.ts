import assert from "node:assert/strict";
import { test } from "node:test";
import { propertyMatches, selectedPropertyFilters } from "@/features/search/property-filter-values";
import { BAKU, propertyGeography, matchesPropertyLandmark, propertySettlementRegions, propertySettlementDistricts } from "@/features/search/property-geography";
import type { Listing } from "./data";
import type { ListingFieldOption } from "./edit-api";
import { initialEditorDraft, listingEditorValues, listingPayload } from "./listing-editor-draft";
import { changeListingCity, listingCityOptions, propertyLocationEditor } from "./property-location-editor";
import { propertyDescriptionFields } from "./property-description";

function field(id: number, choices: Record<string, string> = {}): ListingFieldOption {
  return { id, title: String(id), required: true, type: "field", min: 1, max: 255, placeholder: null,
    options: Object.entries(choices).map(([index, value]) => ({ index, value, disabled: false })) };
}
const upload = { images: [], normalizedPrice: "10", traceId: "test", videoValue: { video: null, busy: false, autoplay: false, removed: false } };

for (const [category, transaction, sale, rent] of [["79", 69, "3722", "3724"], ["80", 76, "3869", "3870"]] as const) {
  test(category + " omits rent period on sale, including stale drafts and edit labels", () => {
    const options = [field(transaction, { [sale]: "Satılır", [rent]: "Kirayə" }), field(70)];
    const draft = initialEditorDraft([], undefined, category);
    for (const adType of ["offer", "wanted"] as const) {
      for (const selected of ["", sale, "Satılır", rent, "Kirayə"]) {
        draft.fieldValues = { [transaction]: selected, 70: "Aylıq" };
        const values = listingEditorValues(draft, adType, options);
        const renting = selected === rent || selected === "Kirayə";
        assert.equal(values.propertyRental, renting);
        assert.equal(values.fieldOptions.some(option => option.id === 70), renting);
        assert.equal(values.editorFieldOptions.some(option => option.id === 70), renting);
        assert.equal(listingPayload(values, upload).fields.some(item => item.field_id === 70), renting);
      }
    }
  });
}

test("location choices round-trip via actual category fields or address, including manual details", () => {
  for (const [category, id] of [["79", 74], ["80", 74], ["81", 79], ["82", 79], ["31", 0], ["83", 0]] as const) {
    let draft = initialEditorDraft([], undefined, category);
    const options = id ? [field(id)] : [];
    draft.data.city = "1";
    const street = "Nizami küçəsi, 42 · 3-cü blok";
    if (id) draft.fieldValues[id] = street;
    else draft.data.address = street;
    let place = propertyLocationEditor(draft, options, "Bakı")!;
    assert.equal(place.settlementOptions.length, 0);
    for (const [key, value] of [["district", "d005"], ["settlement", "d005-mastaga"], ["landmark", "port-baku"]] as const) {
      draft = place.write(draft, place.change(key, value));
      place = propertyLocationEditor(draft, options, "Bakı")!;
      assert.equal(place.selected[key], value);
      assert.equal(place.street, street);
    }
    const payload = listingPayload(listingEditorValues(draft, "offer", options), upload);
    const row = { title: "", location: "Bakı", address: payload.address ?? "",
      formFieldValues: Object.fromEntries(payload.fields.map(item => [item.field_id, item.value])) } as Listing;
    assert.deepEqual(propertyGeography(row), { district: "d005", settlement: "d005-mastaga" });
    assert.ok(matchesPropertyLandmark(row, ["port-baku"]));
    assert.equal(payload.fields.length, options.length);
    const moved = place.write(draft, place.change("district", "d003"));
    assert.equal(propertyLocationEditor(moved, options, "Bakı")?.selected.settlement, undefined);
    assert.equal(propertyLocationEditor(moved, options, "Bakı")?.street, street);
  }
  assert.equal(propertyLocationEditor(initialEditorDraft([], undefined, "84"), [], "Bakı"), undefined);
  const region = propertyLocationEditor(initialEditorDraft([], undefined, "79"), [], "Abşeron")!;
  assert.equal(region.districtOptions.length + region.landmarkOptions.length, 0);
  assert.ok(region.settlementOptions.some(item => item.label === "Masazır"));
});

test("optional property description lines can be found by the corresponding filters", () => {
  for (const categoryId of ["79", "80", "81", "82", "83"]) {
    const fields = propertyDescriptionFields(categoryId, { 69: "3724", 80: "4165" }, "offer");
    for (const field of fields) {
      for (const value of Object.keys(field.choices ?? { 4: "4" })) {
        const description = field.format(value);
        const item: Listing = { id: "1", slug: "test", price: "", age: "", location: "Bakı", image: "",
          title: "Əmlak", adType: "offer", description, formFieldValues: { 69: "3724", 80: "4165" } };
        const key = ["fresh", "plaster"].includes(value) ? "finish" : field.id;
        const choice = field.id === "property_utilities" ? value === "all" ? "gas" : value.split("_")[0] : value;
        const isRange = !field.choices && field.id !== "73";
        const selected = selectedPropertyFilters({ categoryId, attrs: { 69: ["3724"], 80: ["4165"], ...(!isRange && { [key]: [choice] }) },
          ranges: isRange ? { [key]: { min: value, max: value } } : {} });
        assert.ok(selected.some(entry => String(entry.field.id) === key), description);
        assert.ok(propertyMatches(item, selected), description);
      }
    }
  }
});

test("every settlement in the search catalog can be selected and resolves to the same place", () => {
  for (const [id, city] of Object.entries(propertySettlementRegions)) {
    const draft = initialEditorDraft([], undefined, "83");
    const place = propertyLocationEditor(draft, [], city)!;
    const district = propertySettlementDistricts[id][0];
    const scoped = city === BAKU ? propertyLocationEditor(place.write(draft, place.change("district", district)), [], city)! : place;
    assert.ok(scoped.settlementOptions.some(option => option.value === id), id);
    const address = scoped.change("settlement", id);
    assert.equal(propertyGeography({ location: city, title: "", address } as Listing).settlement, id, id);
  }
});

test("a city change removes only dependent location data, even for inactive category fields", () => {
  const draft = initialEditorDraft([], undefined, "79");
  draft.data.city = "1";
  draft.data.address = "Küçə 23";
  draft.subway = "12";
  draft.coordinates = { latitude: 40.42, longitude: 49.87 };
  draft.fieldValues = { 69: "3722", 74: "Sabunçu rayonu", 79: "Köhnə ərazi", 143: "İş yeri" };
  assert.equal(changeListingCity(draft, "1"), draft);
  const moved = changeListingCity(draft, "2");
  assert.deepEqual(moved.fieldValues, { 69: "3722" });
  assert.equal(moved.coordinates, null);
  assert.equal(moved.subway, "");
  assert.equal(moved.data.address, "");
  assert.equal(draft.data.address, "Küçə 23");
});

test("separate legacy area and street stay visible and survive editing the district", () => {
  const fields = [field(74)];
  const draft = changeListingCity(initialEditorDraft([], undefined, "79"), "1");
  draft.subway = "12";
  draft.data.address = "Küçə 23";
  draft.fieldValues[74] = "Köhnə ərazi";
  const place = propertyLocationEditor(draft, fields, "Bakı")!;
  assert.equal(place.street, "Köhnə ərazi · Küçə 23");
  const updated = place.write(draft, place.change("district", "d005"));
  const payload = listingPayload(listingEditorValues(updated, "offer", fields), upload);
  assert.equal(payload.address, place.street);
  assert.match(String(payload.fields[0].value), /Sabunçu/);
  assert.equal(payload.subway_id, 12);
  assert.equal(propertyLocationEditor(updated, fields, "Bakı")!.street, place.street);
});

test("location-aware forms preserve one street with and without a separate area field", () => {
  for (const [category, id] of [["165", 143], ["54", 0], ["48", 0], ["116", 0], ["79", 74]] as const) {
    const fields = id ? [field(id)] : [];
    let draft = changeListingCity(initialEditorDraft([], undefined, category), "1");
    let place = propertyLocationEditor(draft, fields, "Bakı")!;
    draft = place.write(draft, place.change("district", "d005"));
    place = propertyLocationEditor(draft, fields, "Bakı")!;
    const street = "Küçə 23";
    draft = place.write(draft, place.withStreet(street), street);
    const result = propertyLocationEditor(draft, fields, "Bakı")!;
    assert.equal(result.street, street);
    assert.equal(result.selected.district, "d005");
    assert.equal(listingPayload(listingEditorValues(draft, "offer", fields), upload).fields.length, fields.length);
  }
});

test("Abşeron settlements use the current Xırdalan fallback only while the API lacks the region", () => {
  const cities = [{ label: "Xırdalan", value: "77" }];
  const [city] = listingCityOptions("79", cities);
  assert.equal(city.value, cities[0].value);
  const draft = changeListingCity(initialEditorDraft([], undefined, "79"), city.value);
  const place = propertyLocationEditor(draft, [field(74)], city.region ?? city.label)!;
  for (const option of place.settlementOptions) {
    const value = place.change("settlement", option.value);
    const item: Listing = { id: "1", slug: "home", title: "", price: "", age: "", image: "",
      location: "Xırdalan", formFieldValues: { 74: value } };
    assert.equal(propertyGeography(item).settlement, option.value);
  }
  assert.ok(place.settlementOptions.some(option => option.label === "Masazır"));
  const distinct = [...cities, { label: "Abşeron", value: "78" }];
  assert.equal(listingCityOptions("79", distinct), distinct);
  assert.equal(listingCityOptions("84", cities), cities);
});
