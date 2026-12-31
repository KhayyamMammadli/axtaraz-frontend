import assert from "node:assert/strict";
import test from "node:test";
import { combinedPrices, listingConstraints, withoutPrice } from "./listing-constraints";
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

test("A price phrase is taken out of the words; numbers without a currency stay", () => {
  for (const [typed, words] of [
    ["150 -180 manatliq velosiped", "velosiped"],
    ["150-180 manatlıq velosiped", "velosiped"],
    ["150-150 manatliq velosiped", "velosiped"],
    ["150 180 manat velosiped", "velosiped"],
    ["velosiped 150-180 azn", "velosiped"],
    ["velosiped 150 - 180 MANATLIQ", "velosiped"],
    ["velosiped 150-180azn", "velosiped"],
    ["150₼-180₼ velosiped", "velosiped"],
    ["150 manatdan 180 manata qədər velosiped", "velosiped"],
    ["150-dən 180-ə velosiped", "velosiped"],
    ["150-dən 180-ə qədər velosiped", "velosiped"],
    ["velosiped 200 manata qədər", "velosiped"],
    ["200 manatdan ucuz velosiped", "velosiped"],
    ["max 200 azn velosiped", "velosiped"],
    ["200 manatlıq velosiped", "velosiped"],
    ["1 500-2 000 azn noutbuk", "noutbuk"],
    ["noutbuk 1 500-2 000 azn", "noutbuk"],
    ["1 500 azn noutbuk", "noutbuk"],
    ["1.500-2.000 manat noutbuk", "noutbuk"],
    ["500-1 000 azn noutbuk", "noutbuk"],
    ["2-3 min manat noutbuk", "noutbuk"],
    ["2-3 min manatlıq noutbuk", "noutbuk"],
    ["iphone 15 pro 1500 azn", "iphone 15 pro"],
    ["iphone 15 1500 azn", "iphone 15"],
    ["Flip 6 150-180 manat", "Flip 6"],
    ["велосипед 150-180 манат", "велосипед"],
    ["от 150 до 180 манат велосипед", "велосипед"],
    ["180-150 manat velosiped", "velosiped"],
    ["200 azn", "200 azn"],
    ["2 otaqlı mənzil", "2 otaqlı mənzil"],
    ["iphone 13 128 gb", "iphone 13 128 gb"],
    ["manat sikkə 1992", "manat sikkə 1992"],
    ["BMW 2010-2015", "BMW 2010-2015"],
    ["BMW 2010-dan 2015-ə qədər", "BMW 2010-dan 2015-ə qədər"],
    ["205/55 R16", "205/55 R16"],
    ["Manatlı 5 dənə", "Manatlı 5 dənə"],
  ]) assert.equal(withoutPrice(typed), words, typed);
});
