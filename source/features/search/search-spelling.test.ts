import { test } from "node:test";
import assert from "node:assert/strict";
import { nearWord } from "./search-spelling";
import { listingScorer, rankListings, searchWords } from "./search-relevance";
import { rankEntries } from "./universal-search";

test("correction handles a single edit without changing model numbers or short identifiers", () => {
  for (const [a,b] of [["toyta","toyota"],["soyduducu","soyuducu"],["kondisiner","kondisioner"],["ipohne","iphone"],["samsunq","samsung"]]) {
    assert(nearWord(a,b));
    assert(nearWord(b,a));
  }
  for (const [a,b] of [["pro","pru"],["iphone","iphone"],["kia","rio"],["12800","12801"],["a54","a55"],["toyota","toytaq"]]) {
    assert(!nearWord(a,b));
  }
});

test("alternate scripts, compound words, quantities and mixed model codes", () => {
  for (const [a,b] of [["самсунг а54 экран","Samsung A54 ekran"],["стиральная машина 8 кг","paltaryuyan 8 kq"],
    ["АЙФОН 15 ПРО","iPhone15Pro"],["робот пылесос","Robot-tozsoran"],["холодильник 350","soyuducu 350"],
    ["Тойота Приус","Toyota Prius"],["ЖБЛ флип 6","JBL Flip6"],["автомобиль","maşın"]]) {
    assert.deepEqual(searchWords(a),searchWords(b));
  }
});

test("mistyped model outranks accessories, excludes wrong models and still respects exact terms", () => {
  const rows = ["iPhone 15 Pro üçün qab", "iPhone 15 Pro replika", "iPhone 14 Pro", "iPhone 15 Pro"].map(title=>({title,description:"15 ay zəmanət"}));
  for (const term of ["ipohne 15 pro","айфон 15 про"]) {
    const hits = rankListings(rows,term);
    assert.equal(hits[0], rows[3]);
    assert(!hits.includes(rows[2]));
  }
  assert.equal(rankListings(rows,"чехол айфон 15")[0],rows[0]);
  assert.equal(listingScorer("самсунг а54")({ title: "Samsung A55", description: "54 ay" }),0);
  assert.equal(listingScorer("toytaa priuss")({title:"Toyota Prius"}),0);
});

test("business and blog titles share the same search spelling rules", () => {
  const row={title:"Kondisioner servisi",fields:"",body:""};
  for (const group of ["businesses","posts"] as const) {
    for(const term of ["kondisiner","кондиционер"])assert.equal(rankEntries([row],term,x=>x,group)[0]?.item,row);
  }
});

test("neutral searches favour supply and retain requests, including explicit job searches", () => {
  const vacancy = { title: "Sürücü tələb olunur", description: "İş" };
  const service = { title: "Şəxsi sürücü xidməti" };
  assert.deepEqual(rankListings([vacancy, service], "водитель"), [service, vacancy]);
  assert.deepEqual(rankListings([service, vacancy], "работа водитель"), [vacancy]);
  const wanted = { title: "Mənzil kirayə axtarıram", description: "Bakı", adType: "wanted" as const };
  const offer = { title: "Bakıda kirayə mənzil" };
  assert.deepEqual(rankListings([wanted, offer], "квартира баку аренда"), [offer, wanted]);
  assert.deepEqual(rankListings([offer, wanted], wanted.title), [wanted]);
});
