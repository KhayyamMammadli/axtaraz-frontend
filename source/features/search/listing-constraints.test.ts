import assert from "node:assert/strict";
import test from "node:test";
import { combinedPrices, listingConstraints } from "./listing-constraints";
import { getListingResults } from "./listing-results";
import { rankListings } from "./search-relevance";

test("A typed price supplements explicit filters without consuming a model, a year or a size", () => {
  for (const phrase of ["iPhone 15 Pro 256 GB", "Toyota Prius 2014", "205/55 R16", "77 LP 727", "Bakı prospekti 20"]) {
    assert.deepEqual(listingConstraints(phrase), { text: phrase, type: undefined, locations: [], from: undefined, to: undefined });
  }
  const query = listingConstraints("Bakıda Toyota Prius 2014 15–20 min AZN satılır");
  assert.deepEqual(query, { text: "Toyota Prius 2014", type: "offer", locations: ["Bakı"], from: 15000, to: 20000 });
  assert.deepEqual(combinedPrices({priceFrom:"17000",priceTo:"23000"}, query), { priceFrom:"17000",priceTo:"20000" });
  assert.equal(listingConstraints("Gəncədə masa 350 manatadək").to, 350);
  assert.equal(listingConstraints("макбук до 1500 манат").to, 1500);
  assert.equal(listingConstraints("maaş ən az 1200 AZN").from, 1200);
});

test("Two typos may share an exact anchor but cannot change the model number", () => {
  const a = {title:"Samsung Galaxy A54"};
  const b = {title:"Samsung Galaxy A55",description:"54 ay"};
  assert.deepEqual(rankListings([b,a],"samsnug galaxi A54"),[a]);
});

test("Combined city, price, Cyrillic, title and active filters narrow results and counts together", async t => {
  t.mock.method(globalThis, "fetch", async (input: string | URL) => {
    if (new URL(input).pathname.endsWith("/places/cities")) return Response.json({
      success:true, data:[{id:1,title:"Bakı"},{id:2,title:"Gəncə"}],
    });
    const data = [165, 160, 215, 170].map((price, i) => ({
      id: i+1, id_slug: "speaker-" + i, title: "JBL Flip " + (i === 3 ? 5 : 6),
      price, city_id: i === 1 ? 2 : 1, category_id: 901, ownership_id: null, ad_type: "offer",
    }));
    return Response.json({success:true, data, meta:{total:data.length, last_page:1}});
  });
  const term = "Баку Джбл Флип 6 100-200 AZN";
  const filters = {priceFrom:"150"};
  const result = await getListingResults(term,filters,[]);
  assert.deepEqual(result.items.map(item=>item.id),["1"]);
  assert.equal((await getListingResults(term,filters,[],{countOnly:true})).count,1);
  assert.equal((await getListingResults(term,filters,["Gəncə"])).count,0);
  assert.equal((await getListingResults(term,{priceTo:"90"},[])).count,0);
});

test("districts without a city ID stay searchable as text", () => {
  const query = listingConstraints("Abşeronda 10 sot");
  assert.deepEqual(query.locations, []);
  assert.equal(query.text, "Abşeron 10 sot");
});

test("CPU series can be omitted but unrelated numeric details cannot override a model", () => {
  const cpu = { title: "Ryzen 5 5600" };
  const other = { title: "Ryzen 7 5700, RAM 5600" };
  assert.deepEqual(rankListings([other, cpu], "Ryzen 5600"), [cpu]);
});

test("Grouped thousands keep the currency range separate from a model number", () => {
  const range = listingConstraints("Kia Rio 13 000–14 500 AZN");
  assert.equal(range.text, "Kia Rio");
  assert.deepEqual([range.from, range.to], [13000, 14500]);
  assert.equal(listingConstraints("Flip 6 150-180 manat").text, "Flip 6");
});

test("Locative endings on known places and common units match the same listings", () => {
  const garage = { title: "Qaraj, Nizami r., 18 kv.m" };
  for (const area of ["18 m²", "18 kvadrat metr", "18 kv.m"]) {
    assert.deepEqual(rankListings([garage], "Nizamidə qaraj " + area), [garage]);
  }
  assert.equal(rankListings([garage], "Nizami qaraj 19 m²").length, 0);
  const flat = { title: "2 otaqlı mənzil kirayə, Yasamal" };
  assert.equal(rankListings([flat], "Yasamalda 2 otaqlı kirayə").length, 1);
  assert.equal(rankListings([{ title: "MacBook M2" }], "MacBook M3").length, 0);
});

test("A measured quantity must belong to the requested unit without relaxing the model", () => {
  const truck = { title: "Kamaz 6520", description: "20 ton, 10 il" };
  const treadmill = { title: "Qaçış lenti, 2.5 at gücü", description: "14 proqram" };
  const shoe = { title: "Nike Air Max 270 ayaqqabı, 42 ölçü" };
  const car = { title: "Toyota Camry 2018, 2.5 L", categoryId: "57" };
  for (const [row, hit, miss] of [
    [truck, "Kamaz 20 ton", "Kamaz 10 ton"], [treadmill, "qaçış lenti 14 proqram", "qaçış lenti 5 proqram"],
    [shoe, "Nike Air Max 42", "Nike Air Max 41"], [car, "тойота камри 2.5", "Camry 3.5"],
    [{ title: "Bosch 8 kq paltaryuyan" }, "Bosch 8kg", "Bosch 9kg"],
    [{ title: "Router Wi-Fi 6" }, "router wifi 6", "router WiFi 5"],
    [{ title: "PlayStation 5" }, "плейстейшен 5", "плейстейшен 4"],
  ] as const) {
    assert.equal(rankListings([row], hit).length, 1, hit);
    assert.equal(rankListings([row], miss).length, 0, miss);
  }
});
