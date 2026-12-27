import assert from "node:assert/strict";
import { test } from "node:test";
import { rankListings } from "./search-relevance";

// Each row is an isolated test fixture. Include neighbouring products and
// accessories in the candidate pool so a match outside the leaf fails.
type Probe = [categoryId: number, title: string, query: string, category?: string];
const probes: Probe[] = [
  [29, "Elektrik velosipedi 350W", "elektrik velosiped"],
  [57, "Toyota Prius 2014 hibrid", "Тойота Приус"],
  [56, "Toyota Prius əyləc diski", "Prius tormoz diski"],
  [59, "Yamaha MT-07 2020", "мотоцикл ямаха 2020", "Motosikletlər və mopedlər"],
  [61, "Kamaz 6520 özüboşaldan", "yük maşını Kamaz", "Yük maşınları və qoşqular"],
  [62, "MTZ-82 traktor", "трактор мтз82"],
  [58, "JCB 3CX ekskavator", "JCB эксковатор"],
  [60, "Qeydiyyat nişanı", "avto nomre"],
  [63, "Alüminium qayıq 4 m", "алюминиевая лодка"],
  [64, "Mercedes Sprinter mikroavtobus", "мерседес микроавтобус"],
  [65, "iPhone 15 Pro 256 GB", "ayfon 15 pro 256gb"],
  [69, "MacBook Air M2", "ноутбук макбук эйр", "Noutbuklar"],
  [30, "iPhone 15 üçün telefon qabı", "ayfon 15 kabura"],
  [70, "PlayStation 5 disk versiyası", "PS5"],
  [72, "Samsung 55 Smart TV", "Samsung televizor 55", "Televizorlar"],
  [66, "AirPods Pro 2", "эйрподс про 2"],
  [75, "Canon EOS 250D kamera", "фотоаппарат кэнон 250D"],
  [76, "Apple Watch Series 8", "эппл вотч 8"],
  [78, "iPad 9 64GB", "планшет айпад 9", "Planşetlər"],
  [67, "Dell 27 monitor", "монитор делл 27"],
  [68, "Logitech MX Master siçan", "мышка лоджитек"],
  [73, "TP-Link Archer AX55 router", "роутер AX55"],
  [74, "HP LaserJet Pro M404dn", "принтер лейзерджет", "Printerlər"],
  [77, "Gaming PC Ryzen 5 5600 RTX 3060", "Rayzen 5 5600"],
  [71, "Azercell", "азерселл номер телефона"],
  [79, "Yasamalda 2 otaqlı mənzil", "квартира 2 комнаты"],
  [31, "Bağ sahəsi, 5 sot", "bağ sahəsi 5 sot"],
  [80, "Həyət evi, Mərdəkan", "Мардакян дом"],
  [81, "Torpaq sahəsi, Abşeron, 10 sot", "абшерон участок 10 соток"],
  [82, "Ofis, Nərimanov", "офис нариманов"],
  [83, "Qaraj, Nizami", "гараж низами"],
  [84, "Batumi şəhərində satılan mənzil", "Батуми квартира"],
  [33, "Nokia 3310 düyməli telefon", "нокиа 3310"],
  [35, "Masaüstü kompüter Ryzen 5", "настольный компьютер райзен 5"],
  [42, "Avtomobil üçün salon ayaqaltıları", "avtomobil ayaqaltısı"],
];

const listings = probes.map(([categoryId, title, , category]) => ({ categoryId, title, category }));

test("multilingual search ranks the intended product in each transport, electronics and property leaf", () => {
  for (const [id, , query] of probes) {
    assert.equal(rankListings(listings, query)[0]?.categoryId, id, query);
  }
});

test("aliases preserve model, capacity, year and room count", () => {
  for (const term of ["макбук эйр М3", "PS4", "айфон 15 512гб", "Yamaha MT-09", "Kamaz 6521", "Приус 2017", "квартира 3 комнаты"]) {
    assert.deepEqual(rankListings(listings, term), [], term);
  }
});

test("a photo camera query excludes security cameras", () => {
  const security = { title: "Təhlükəsizlik kamerası", categoryId: 30 };
  assert.deepEqual(rankListings([security], "fotoaparat"), []);
});

test("An exact edition ranks before another edition, including when storage interrupts the phrase", () => {
  const max = { title: "iPhone 15 Pro Max 256 GB" };
  const pro = { title: "Apple iPhone 15 Pro Black 256 GB" };
  const base = { title: "Apple iPhone 15 256 GB" };
  const stock = [max, pro, base];
  assert.equal(rankListings(stock, "iPhone 15")[0], base);
  assert.equal(rankListings(stock, "ayfon 15 pro 256GB")[0], pro);
  assert.equal(rankListings(stock, "iPhone 15 Pro Max")[0], max);
  assert.equal(rankListings([max], "iPhone 15 Pro")[0], max);
});
