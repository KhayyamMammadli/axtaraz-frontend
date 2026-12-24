import assert from "node:assert/strict";
import { test } from "node:test";
import { rankListings, searchScore } from "./search-relevance";

const services: [string, ...string[]][] = [
  ["İngilis dili kursları, IELTS", "ingilis dili kursu", "english kurs", "курсы английского"],
  ["Kamera və təhlükəsizlik sistemləri", "təhlükəsizlik kamerası"],
  ["Logo və korporativ üslub dizaynı", "loqo dizaynı", "логотип дизайн"],
  ["Toy və nişan üçün aparıcı", "toy aparıcısı", "ведущий свадьба"],
  ["Mebel yığılması və təmiri", "mebel yığımı", "сборка мебели"],
  ["Mənzil və ofis təmizliyi", "ofis təmizləmə", "уборка офиса"],
  ["Ekspress kuryer xidməti", "kuryer xidmətləri"],
  ["Paltaryuyan və soyuducu təmiri", "ремонт холодильника"],
  ["İtlər üçün gəzdirmə və qulluq", "it gəzdirilməsi"],
  ["Vebsayt və mobil tətbiq hazırlanması", "veb sayt hazırlanması"],
  ["Rent a car, Bakı", "avtomobil icarəsi", "аренда авто"],
  ["585 əyarlı qızıl sırğa", "585 qızıl sırğalar", "золотые серьги"],
  ["Üz üçün nəmləndirici krem", "крем для лица"],
  ["Elektron termometr", "электронный термометр"],
];

test("Service and retail searches understand inflections while keeping the service or product type", () => {
  const inventory = services.map(([title]) => ({ title }));
  for (const [title, ...queries] of services) {
    for (const query of queries) {
      assert.equal(rankListings(inventory, query)[0]?.title, title, query);
    }
  }
});

test("A qualifier cannot be removed outside its own category", () => {
  const cook = { title: "Restorana aşpaz tələb olunur", categoryId: 165 };
  const course = { title: "Aşpaz təlimi", categoryId: 94 };
  for (const query of ["aşpaz vakansiyası", "работа повар"]) {
    assert.deepEqual(rankListings([course, cook], query), [cook]);
  }
  assert.deepEqual(rankListings([cook, course], "aşpaz kursu"), [course]);
  for (const [title, query] of [
    ["Soyuducu satılır", "soyuducu təmiri"],
    ["Qızıl sırğa 585", "qızıl sırğalar 750"],
    ["Toy foto çəkilişi", "toy aparıcısı"],
    ["Avtomobil satılır", "rent a car"],
    ["IELTS İngilis dili kursları", "fransız dili kursu"],
  ]) {
    assert.equal(searchScore({ title }, query), 0, query);
  }
});

test("Conversational searches preserve the object and service being requested", () => {
  for (const [query, title, other] of [
    ["usta kondisioner", "Kondisioner quraşdırılması", "Kondisioner 12000 BTU"],
    ["işlək kafe", "İşlək kiçik qəhvəxana", "Kafe üçün oturacaq"],
    ["pişik evi", "Pişik üçün yumşaq yuva", "Həyət evi"],
    ["qadın üçün ətir", "Qadın ətri", "Kişi ətri"],
  ]) {
    const target = { title, categoryId: 98 };
    assert.deepEqual(rankListings([{title: other}, target], query), [target]);
  }
  assert.equal(searchScore({ title: "Kondisioner təmir dəsti", categoryId: 117 }, "kondisioner ustası"), 0);
});
