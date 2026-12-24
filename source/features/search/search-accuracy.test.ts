import assert from "node:assert/strict";
import { test } from "node:test";
import { getLocalSamples } from "./local-samples";
import { listingQuery, rankListings } from "./search-relevance";

// Labels are stable fixture IDs, not search terms taken from the winning row.
// Only the lost item is test-only. The other listings come from the development catalogue.
const catalog = [
  ...getLocalSamples(),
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

test("general sections and alternative expressions work globally and inside their own category", t => {
  const all = getLocalSamples();
  if (!all.length) return t.skip("local samples disabled");
  const checks = [
    ["29", "elektrik velosiped", "29-1"], ["31", "bağ sahəsi", "31-1"],
    ["33", "Nokia 3310", "33-1"], ["36", "bağ çətiri", "36-1"],
    ["37", "Bosch elektrik çaydanı", "37-1"],
    ["100", "tamada", "100-1"], ["152", "körpə üçün yataq dəsti", "152-1"],
    ["46", "dizayner işi", "46-2"], ["41", "peşəkar soba", "41-1"],
    ["42", "maşın üçün baqaj", "42-2"], ["47", "krossovka", "47-1"],
    ["54", "biznes lanç", "54-2"],
  ];
  for (const [category, term, id] of checks) {
    assert.equal(rankListings(all, term)[0]?.id, "sample-" + id, term);
    assert.equal(getLocalSamples(category, term)[0]?.id, "sample-" + id, term);
  }
});

test("related titles preserve brand, size, service and product intent", () => {
  const exact = { title: "Nike krossovka 42" };
  const related = { title: "Nike idman ayaqqabısı, 42" };
  const shoes = [{ title: "Nike idman ayaqqabısı, 43" }, { title: "Puma idman ayaqqabısı 42" }, related, exact];
  assert.deepEqual(rankListings(shoes, "Nike krossovka 42"), [exact, related]);
  assert.deepEqual(rankListings(shoes, "Adidas krossovka"), []);
  for (const [term, title] of [
    ["tamada", "Televiziya aparıcısı"], ["körpə üçün yataq dəsti", "Körpə üçün dəsmal"],
    ["peşəkar soba", "Restoran sobası təmiri"], ["maşın üçün baqaj", "Dam baqajı rezini"],
    ["dizayner işi", "Dizayner xidməti"], ["biznes lanç", "Səhər yeməyi menyusu"],
    ["Nokia 3310", "Nokia 105"], ["Bosch elektrik çaydanı", "Bosch paltaryuyan"],
    ["elektrik velosiped", "Dağ velosipedi"], ["bağ sahəsi", "Bağ evi"],
    ["bağ çətiri", "Bağ kreslosu"],
  ]) {
    assert.deepEqual(rankListings([{ title }], term), [], term);
  }
});

test("category evidence supports genre and shoe model searches without dropping qualifiers", () => {
  const books = { categoryId: 133, title: "Harry Potter kolleksiyası, 7 kitab" };
  const novel = { categoryId: "133", title: "Tarixi roman" };
  const other = [
    { categoryId: 137, title: "Harry Potter LEGO" },
    { categoryId: 133, title: "Harry Potter boyama kitabı" },
    { categoryId: 133, title: "Ədəbiyyat dərsliyi" },
  ];
  assert.deepEqual(rankListings([...other, books, novel], "bədii ədəbiyyat"), [books, novel]);
  assert.deepEqual(rankListings([...other, books, novel], "bədii ədəbiyyat 7 kitab"), [books]);
  const shoe = { categoryId: 111, title: "Nike Air Max 270 ayaqqabı, 42 ölçü" };
  const trainers = { categoryId: 43, title: "Adidas Ultraboost 43" };
  const clothing = [shoe, trainers, { categoryId: 111, title: "Nike gödəkçə" },
    { categoryId: 111, title: "Nike Air Max üçün bağcıqlar" }, { categoryId: 57, title: "Nike Air Max" }];
  assert.deepEqual(rankListings(clothing, "idman ayaqqabısı"), [shoe, trainers]);
  assert.deepEqual(rankListings(clothing, "krossovka 42"), [shoe]);
  assert.deepEqual(rankListings(clothing, "idman ayaqqabısı Nike 43"), []);
});

test("a complete aquarium with a filter ranks after a separate filter, before purchase requests", () => {
  const kit = { title: "200 litrlik akvarium, tam komplekt", description: "Filtr, qızdırıcı, işıq və dekor ilə." };
  const wanted = { title: "Akvarium alıram", description: "Dib filtri və dekor ilə.", adType: "wanted" as const };
  const filter = { title: "Akvarium üçün xarici filtr" };
  assert.deepEqual(rankListings([wanted, kit, filter], "akvarium filtri"), [filter, kit, wanted]);
});

test("generic car queries put cars before toys without changing qualified queries", () => {
  const toy = { categoryId: 142, title: "Elektrik uşaq avtomobili" };
  const car = { categoryId: 57, title: "Kia Rio 2019" };
  assert.equal(rankListings([toy, car], "maşın")[0], car);
  assert.deepEqual(rankListings([toy, car], "uşaq avtomobili"), [toy]);
  assert.deepEqual(rankListings([toy, car], "Toyota Prius"), []);
});
