import assert from "node:assert/strict";
import { test } from "node:test";
import { getLocalSamples } from "./local-samples";
import { listingQuery, rankListings } from "./search-relevance";

// Labels are stable fixture IDs, not search terms taken from the winning row.
// The three generic branches without local stock have test-only examples.
const catalog = [
  ...getLocalSamples(),
  { id: "sample-33-1", parentId: "5", categoryId: "33", title: "Nokia 3310 düyməli telefon", category: "Telefonlar" },
  { id: "sample-37-1", parentId: "9", categoryId: "37", title: "Bosch elektrik çaydanı", category: "Məişət texnikası" },
  { id: "sample-48-1", parentId: "20", categoryId: "48", title: "İtirilmiş qəhvəyi pulqabı", category: "İtmiş əşyalar", adType: "lost" as const },
];

// Each query must find the specified item first. Only generic intents accept
// any listing from the requested leaf. Include competing products and parts.
const cases: [string, ...string[]][] = [
  ["71", "mobil nömrə", "mobil nomre", "telefon nömrəsi", "sim kart", "mobil nömrələr", "номер телефона", "мобильный номер", "simkart", "mobil nomer"],
  ["71-1", "0507070101", "+994 50 707 01 01", "050 707 01 01"],
  ["60", "maşın nömrəsi", "avtomobil nömrəsi", "dövlət nömrə nişanı", "avto nomre", "автомобильный номер"],
  ["60-1", "77LP727", "77 LP 727"],
  ["57-1", "prius", "тойота приус", "toyta prius", "Toyota 2014", "hibrid maşın"],
  ["57-2", "toyota corolla", "королла 2018"],
  ["56-1", "prius əyləc diski", "prius tormoz diski"],
  ["56-3", "yay təkərləri", "летние шины 205 55 р16"],
  ["65-1", "ayfon 15 pro", "айфон 15 про", "iphone15pro", "ipohne 15", "telefon 256 gb"],
  ["65-2", "самсунг а54", "samsunq a54", "Galaxy A54"],
  ["30-1", "iphone 15 kabro", "чехол айфон 15"],
  ["30-2", "a54 ekran", "самсунг а54 экран"],
  ["74-1", "laminator A4"],
  ["79-1", "Nəsimi kirayə", "otaq kirayəsi", "квартира насими аренда"],
  ["84-1", "batumi menzil"], ["84-2", "istanbul kiraye"], ["82-1", "anbar kirayə", "icarə anbar"],
  ["93-1", "yük daşıma"], ["93-2", "kuryer xidməti"],
  ["96-1", "maşın diaqnostikası"], ["98-1", "kondisioner montajı"],
  ["98-2", "kamera quraşdırılması"], ["99-1", "onlayn muhasibat"],
  ["100-1", "свадьба ведущий"], ["101-1", "ofis catering"], ["103-1", "evdə manikür"],
  ["104-1", "uşaq dayəsi"], ["105-1", "fizioterapiya"], ["108-1", "icbari sığorta"],
  ["110-1", "dərzi"], ["85-2", "cnc dəzgah"],
  ["33-1", "nokia3310", "нокиа 3310"], ["112-1", "saç feni"], ["111-1", "gelinlik 38"],
  ["115-2", "fermuarlı çanta"], ["35-1", "компьютер райзен 5", "ryzen5"], ["35-2", "офисный компьютер"],
  ["117-1", "холодильник 350", "soyduducu 350"], ["117-2", "стиральная машина 8 кг", "paltar yuyan 8 kq"],
  ["117-4", "qabyuyan", "посудомоечная машина"], ["117-5", "kondisiner 12000"],
  ["117-6", "робот пылесос", "robot tozsoran"], ["117-7", "tozsoran filtr"],
  ["118-1", "metbex mebeli"], ["119-2", "metbex krani"], ["123-1", "asma çilçıraq"],
  ["124-1", "pambiq desmal"], ["127-2", "ütü masası"], ["128-2", "черный чай"],
  ["37-1", "bosch çaydan", "elektrik caydan"], ["38-2", "alüminium nərdivan"],
  ["39-1", "pişik yuvası"], ["40-2", "bazar arabası"], ["41-1", "restoran sobası"],
  ["42-2", "dam baqajı"], ["43-2", "kişi palto"], ["44-1", "üz kremi"],
  ["45-1", "шахматы"], ["129-1", "elektrik samokat"], ["131-2", "vinil plastinka"],
  ["132-1", "tar ağac"], ["133-2", "pulsuz kitab"], ["135-2", "ciddi tanışlıq"], ["136-2", "teatr bileti"],
  ["46-2", "dizayner vakansiyası"], ["165-1", "aşpaz işi"], ["166-1", "administrator iş axtarır"],
  ["47-1", "outlet ayaqqabı"], ["48-1", "itkin pulqabı", "pulqabı itib"],
  ["49-1", "gecə işığı"], ["137-1", "oyuncaq qatar"], ["138-2", "oğlan gödəkçə"],
  ["139-1", "riyaziyyat 7 sinif"], ["141-1", "uşaq arabası", "детская коляска", "kolyaska"],
  ["141-2", "uşaq arabası yağışlıq"], ["143-2", "uşaq yemək stulu"], ["144-2", "kitab rəfi"],
  ["145-2", "yürütəc"], ["146-1", "isofix oturacaq"], ["147-1", "uşaq vannası"],
  ["148-2", "sterilizator"], ["149-2", "uşaq slinq"], ["150-2", "oyun manej"],
  ["151-1", "uşaq sürüşkəni"], ["152-1", "uşaq yataq dəsti"], ["153-1", "boyölçən"],
  ["50-1", "quş yuvası"], ["156-1", "pişik çantası"], ["157-1", "akvarium xarici filtr"],
  ["159-1", "saanen keçi"], ["160-2", "angora dovşan"], ["161-1", "hamster"],
  ["162-1", "qarabag ati"], ["163-2", "terrarium tısbağa"], ["164-1", "ev ilbizi"],
  ["51-1", "işlək qəhvəxana"], ["52-2", "əlil arabası"], ["53-2", "золотой кулон"],
  ["54-2", "nahar menyusu"], ["55-1", "fındıq ləpəsi"], ["28-2", "stolüstü tennis"],
];

test("search benchmark: first result for judged queries across all 28 roots", t => {
  if (!getLocalSamples().length) return t.skip("local samples disabled");
  const roots = new Set<string>();
  const failures: string[] = [];
  const queries = new Set<string>();
  let topThree = 0;
  for (const [id, ...terms] of cases) {
    const expected = (row: typeof catalog[number]) => id.includes("-") ? row.id === "sample-" + id : row.categoryId === id;
    const target = catalog.find(expected);
    assert(target, id);
    roots.add(target.parentId);
    for (const term of terms) {
      assert(!queries.has(term));
      queries.add(term);
      const { text, type } = listingQuery(term);
      const hits = rankListings(catalog.filter(item => !type || item.adType === type), text);
      if (hits.slice(0, 3).some(expected)) topThree++;
      if (!hits.length || !expected(hits[0])) failures.push(term + " → " + (hits[0]?.id ?? "∅"));
    }
  }
  assert.equal(roots.size, 28);
  t.diagnostic(`Top 1: ${queries.size - failures.length}/${queries.size}. Top 3: ${topThree}/${queries.size}. ${failures.join(", ")}`);
  assert((queries.size - failures.length) / queries.size >= 0.95);
});

test("number aliases keep categories, operators, digits and seller contact separate", () => {
  const phone = { title: "Smartfon", description: "Mobil nömrə ilə əlaqə", categoryId: 65 };
  const mobile = { title: "Azercell", categoryId: 71, mobileNumber: { prefix: "50", digits: "7070101" } };
  const plate = { title: "Qeydiyyat nişanı", categoryId: 60 };
  const rows = [phone, mobile, plate];
  for (const query of ["telefon nomresi", "mobil nömrə azercell", "мобильный номер", "0507070101", "sim-kart", "mobil nömrə +994507070101"]) {
    assert.deepEqual(rankListings(rows, query), [mobile], query);
  }
  for (const query of ["mobil nömrə Bakcell", "0507070102", "mobil nömrə 99999", "sim kart 0123"]) {
    assert.deepEqual(rankListings(rows, query), [], query);
  }
  assert.deepEqual(rankListings(rows, "maşın nömrəsi"), [plate]);
  assert.deepEqual(rankListings(rows, "telefon"), [phone]);
});

test("number search reads only the product number field in a mobile number listing", async () => {
  const { publicNumber } = await import("./public-number");
  const row = { id: 42, title: "Yadda qalan", id_slug: "demo", price: 10, image: "", category_id: 71,
    params: { fields: [{ field_id: 54, value: "0507070101" }] } };
  assert.deepEqual(publicNumber(row), { prefix: "50", digits: "7070101" });
  assert.equal(publicNumber({ ...row, category_id: 65 }), undefined);
  assert.equal(publicNumber({ ...row, params: { fields: [{ field_id: 53, value: "0507070101" }] } }), undefined);
});
