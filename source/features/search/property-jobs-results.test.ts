import assert from "node:assert/strict";
import { test } from "node:test";
import type { ListingProduct } from "@/features/listings/api";
import { filtersToQuery, parseFilters, searchParamsRecord, type UrlParams } from "./filter-url";
import { getListingResults } from "./listing-results";

type Row = Pick<ListingProduct, "title"> & Partial<ListingProduct>;

function ad(title: string, fields: Record<number, number | string> = {}, extra: Partial<ListingProduct> = {}): Row {
  return { title, fields: Object.entries(fields).map(([id, value]) => ({ field_id: Number(id), value })), ...extra };
}

// Both alternatives must survive. Near misses differ in one independent field.
// Mock the public feeds only, leaving the URL, record conversion and result/count paths intact.
function results(categories: number[], query: UrlParams, first: Row, second: Row, ...excluded: Row[]) {
  for (const id of categories) test(`category ${id} combines ${Object.keys(query).join(", ")}`, async t => {
    const category = String(id);
    const locations = id === 84 ? [] : ["Salyan"];
    const rows = [first, ...excluded, { ...second, id: 200 }];
    if (locations.length) rows.push({ ...first, city_id: 2 });
    const data = rows.map((row, index) => ({
      id: 100 + index, id_slug: "ad-" + index, category_id: id, ownership_id: null,
      city_id: 1, ad_type: "offer", price: 1200, image: "", ...row,
    }));
    t.mock.method(globalThis, "fetch", async (input: string | URL) => {
      const url = new URL(input);
      if (url.pathname.endsWith("/places/cities")) {
        return Response.json({ success: true, data: [{ id: 1, title: "Salyan" }, { id: 2, title: "Gəncə" }] });
      }
      if (url.pathname.endsWith("/form-elements/inputs")) {
        const form_elements = id === 165 || id === 166 ? [{ id: 144, type: "checkbox", title: "Distant iş" }] : [];
        return Response.json({ success: true, data: { form_elements } });
      }
      assert(url.pathname.endsWith("/listings/products"), url.pathname);
      assert.equal(url.searchParams.get("category_id"), category);
      assert(![...url.searchParams.keys()].some(key => key.startsWith("attrs[")), url.search);
      return Response.json({ success: true, data });
    });
    const parsed = parseFilters({ category, ...query });
    const params = new URLSearchParams(filtersToQuery(new URLSearchParams(), parsed));
    const filters = parseFilters(searchParamsRecord(params));
    assert.deepEqual(filters, parsed);
    const result = await getListingResults("", filters, locations);
    assert.deepEqual(result.items.map(item => item.id), ["100", "200"]);
    assert.equal(result.count, 2);
    const preview = await getListingResults("", filters, locations, { countOnly: true });
    assert.equal(preview.count, result.count);
    assert.deepEqual(preview.items, []);
  });
}

results([1, 29], { adx_transport_class: ["car", "moto"], atransport_intent: "offer" },
  ad("Toyota sedan"), ad("Yamaha motosiklet"), ad("Traktor"), ad("Sedan axtarıram", {}, { ad_type: "wanted" }));

results([14, 42], { adx_spares_kind: "tyres,electric", adx_part_source: "original" },
  ad("Orijinal şinlər"), ad("OEM starter"), ad("Orijinal əyləc diski"), ad("Qeyri-orijinal starter"));

results([56], { a10: "4050", atire_width: "205,215", atire_profile: "55", arim_diameter: "16", atire_season: "summer" },
  ad("Yay şinləri 205/55 R16"), ad("Yay şinləri 215/55 R16"),
  ad("Qış şinləri 205/55 R16"), ad("Yay şinləri 225/55 R16"),
  ad("Yay şinləri 205/45 R16 və 225/55 R17"), ad("Yay şinləri 205/55 R17"));

results([57], { a12: "3841,3742", a15: "7689", r20: "2020~2023", rdx_engine_hp: "120~180" },
  ad("Toyota, 120 a.g.", { 12: 3841, 15: 7689, 20: 2020 }), ad("BMW, 180 hp", { 12: 57, 15: 356, 20: 2023 }),
  ad("BMW, 181 hp", { 12: 3742, 15: 7689, 20: 2023 }), ad("BMW, 150 hp", { 12: 3742, 15: 7688, 20: 2023 }),
  ad("Toyota, 150 hp", { 12: 3841, 15: 7689, 20: 2019 }), ad("Audi, 150 hp", { 12: 3740, 15: 7689, 20: 2022 }));

results([58], { a22: "4068,37788", adx_machine_drive: "tracks", rwork_hours: "100~300" },
  ad("Tırtıllı ekskavator 100 motosaat"), ad("Tırtıllı buldozer 300 motosaat"),
  ad("Təkərli ekskavator 200 motosaat"), ad("Tırtıllı ekskavator 301 motosaat"), ad("Tırtıllı avtokran 200 motosaat"));

results([59], { a26: "4090,4094", r27: "125~500", rdx_engine_hp: "10~30" },
  ad("Honda 10 hp", { 26: 4090, 27: 125 }), ad("Yamaha 30 hp", { 26: 4094, 27: 500 }),
  ad("Yamaha 31 hp", { 26: 4094, 27: 500 }), ad("Honda 20 hp", { 26: 4090, 27: 600 }), ad("BMW 20 hp", { 26: 4089, 27: 400 }));

results([60], { plate_region: "77", plate_series: "LP", plate_serial: "72", atransport_intent: "offer,wanted" },
  ad("77-LP-727"), ad("77-LP-726", {}, { ad_type: "wanted" }),
  ad("77-LP-720", {}, { ad_type: "lost" }), ad("10-LP-727"), ad("77-LT-727"), ad("77-LP-111"));

results([61], { a29: "37787", a11: "man,volvo", rdx_truck_payload: "5~8.5" },
  ad("MAN yük maşını, yükgötürmə 5 ton"), ad("Volvo yük maşını, yükgötürmə 8,5 t"),
  ad("MAN yük maşını, ümumi kütlə 7 ton"), ad("Volvo qoşqu, yükgötürmə 6 t"), ad("Ford yük maşını, yükgötürmə 7 t"));

results([62], { a34: "7697,7698", adx_machine_drive: "wheels", rdx_tractor_hours: "100~300" },
  ad("Təkərli traktor 100 motosaat"), ad("Təkərli kombayn 300 motosaat"),
  ad("Tırtıllı traktor 100 motosaat"), ad("Təkərli traktor 1 200 motosaat"), ad("Təkərli kultivator 200 motosaat"));

results([63], { a38: "4054,4055", rvessel_length: "5~8", rdx_passenger_count: "4~6" },
  ad("Kater 5 m, 4 nəfərlik"), ad("Qayıq 8 m, 6 yerlik", { 38: 4055 }),
  ad("Kater 6 m, 7 nəfərlik"), ad("Yaxta 9 m, 4 yerlik"), ad("Qayıq 6 m, 4 yerlik", { 38: 4056 }));

results([64], { a40: "37780,37782", rseat_count: "20~40", rdx_engine_hp: "150~250" },
  ad("Dizel avtobus 20 yerlik, 150 hp"), ad("Elektro avtobus 40 yerlik, 250 hp"),
  ad("Dizel avtobus 41 yerlik, 200 hp"), ad("Dizel avtobus 30 yerlik, 149 hp"), ad("Benzin avtobus 30 yerlik, 200 hp"));

results([3, 31], { adx_property_financing: "mortgage,internal", aproperty_intent: "offer" },
  ad("Mənzil ipotekaya yararlıdır"), ad("Daxili kreditlə satılır"),
  ad("İpotekaya yararlı deyil"), ad("İpoteka mümkündür", {}, { ad_type: "wanted" }), ad("Kreditlə satılır"));

results([79], { a69: "3724", a70: "monthly", a73: "2,5plus", r72: "65~130", afurnished: "yes" },
  ad("Mebelli", { 69: 3724, 70: "monthly", 73: 2, 72: 65 }), ad("Aylıq kirayə, 6 otaqlı mebelli mənzil 130 m²"),
  ad("Aylıq kirayə, 3 otaqlı mebelli mənzil 85 m²"), ad("Günlük kirayə, 2 otaqlı mebelli mənzil 100 m²"),
  ad("Aylıq kirayə, 2 otaqlı mebelsiz mənzil 90 m²"), ad("Aylıq kirayə, 2 otaqlı mebelli mənzil 60 m²"));

results([80], { a75: "7431,7433", r77: "100~200", r78: "4~8" },
  ad("Həyət evi, 100 m², 4 sot"), ad("Villa, 200 m², 8 sot"),
  ad("Bağ evi, 150 m², 6 sot"), ad("Villa, 90 m², 5 sot"), ad("Villa, 150 m², 9 sot"));

results([80], { aproperty_utilities: "water,gas", a76: "3869" },
  ad("Villa satılır. Su var."), ad("Villa satılır. Qaz var."),
  ad("Villa kirayə verilir. Su və qaz var."), ad("Villa satılır. İşıq var."), ad("Villa satılır. Su və qaz yoxdur."));

results([81], { adx_land_use: "building,business", r78: "4~6", adeed: "yes" },
  ad("Tikinti üçün 4 sot, çıxarış var"), ad("Kommersiya üçün 6 sot", {}, { deed: true }),
  ad("Tikinti üçün 7 sot, çıxarış var"), ad("Tikinti üçün 6 sot, çıxarış yoxdur"), ad("Əkin üçün 5 sot, çıxarış var"));

results([82], { a80: "4165", a73: "2,3", aoffice_building: "business_center" },
  ad("Biznes mərkəzində 2 otaqlı ofis"), ad("Biznes mərkəzində 3 otaqlı ofis"),
  ad("Biznes mərkəzində 4 otaqlı ofis"), ad("Villada 2 otaqlı ofis"), ad("Biznes mərkəzində 2 otaqlı mağaza"));

results([83], { agarage_transaction: "sale", adx_garage_material: "metal,concrete", rdx_garage_width: "3~4" },
  ad("Metal qaraj satılır, eni 3 m"), ad("Beton qaraj satılır, eni 4 m"),
  ad("Beton qaraj kirayə verilir, eni 4 m"), ad("Metal qaraj satılır, eni 2 m"), ad("Daş qaraj satılır, eni 3 m"));

results([84], { adx_foreign_country: "ge,tr", a82: "3873", r83: "75~100" },
  ad("Batumi, mənzil satılır, 75 m²"), ad("İstanbulda mənzil satılır, 100 m²"),
  ad("Moskvada mənzil satılır, 90 m²"), ad("Batumi, mənzil kirayə verilir, 90 m²"), ad("İstanbulda mənzil satılır, 101 m²"));

for (const id of [18, 46, 165, 166]) {
  const remote = id === 165 || id === 166;
  const job = (title: string, salary_period = "monthly", price = 1200, distant = 0) =>
    ad(title, { 144: distant }, { price, salary_period });
  results([id], { adx_workplace: "hybrid", adx_job_language: "ru,en", adx_salary_period: "monthly",
    price_from: "900", price_to: "1400", ...(remote && { aform_144: "0" }) },
    job("Hibrid iş rejimi, rus dili", "monthly", 900), job("Hibrid iş, ingilis dili", "monthly", 1400),
    job("Hibrid iş rejimi deyil, rus dili"), job("Hibrid iş, türk dili"), job("Hibrid iş, rus dili tələb olunmur"),
    job("Hibrid iş, rus dili", "daily"), job("Hibrid iş, rus dili", "monthly", 1401),
    ...(remote ? [job("Hibrid iş, rus dili", "monthly", 1200, 1)] : []));
}

results([20, 48], { adx_lost_object: "keys,wallet", adx_lost_status: "missing", adx_lost_location: "metro" },
  ad("Metroda açarlarımı itirdim"), ad("Pulqabı metroda itib"),
  ad("Metroda açar tapılıb"), ad("Metroda sənəd itib"), ad("Taksidə pulqabı itib"));

test("real estate cards and region filters agree when a Bakı record refers to Novxanı", async t => {
  t.mock.method(globalThis, "fetch", async (input: string | URL) => {
    const url = new URL(input);
    if (url.pathname.endsWith("/places/cities")) {
      return Response.json({ success: true, data: [{ id: 1, title: "Bakı" }] });
    }
    assert.ok(url.pathname.endsWith("/listings/products"));
    return Response.json({ success: true, data: [
      { id: 9101, ownership_id: null, id_slug: "novxani", title: "Bağ evi, Novxanı, 4 sot", category_id: 80,
        ad_type: "offer", price: 87000, image: "", city_id: 1 },
    ] });
  });
  const filters = parseFilters({ category: "80", price_from: "87000", price_to: "87000", seller: "individual" });
  const card = (await getListingResults("", filters, [])).items.find(row => row.id === "9101");
  assert.equal(card?.location, "Abşeron");
  for (const region of ["Bakı", "Abşeron"]) {
    const result = await getListingResults("", filters, [region]);
    assert.equal(result.items.some(row => row.id === "9101"), region === "Abşeron");
  }
});
