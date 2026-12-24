import { normalizeHomePhrases, russianHomeTerms } from "./home-search-terms";
import { russianServiceTerms } from "./service-search-terms";

// Product words are normalized in both the query and the listing. Preserve й
// before NFKD folds it into и. Unsupported scripts are left untouched.
const cyrillic: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "yo", ж: "j", з: "z",
  и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r",
  с: "s", т: "t", у: "u", ф: "f", х: "x", ц: "ts", ч: "c", ш: "s", щ: "s",
  ъ: "", ы: "i", ь: "", э: "e", ю: "yu", я: "ya", ә: "e", ҹ: "c", ҝ: "g",
  ғ: "g", ј: "y", һ: "h", ө: "o", ү: "u", ґ: "g",
};

const russian: Record<string, string> = {
  ...russianServiceTerms, ...russianHomeTerms,
  плейстейшен: "playstation", плейстейшн: "playstation", камри: "camry",
  номер: "nomre", номера: "nomre", мобильный: "mobil", мобильные: "mobil", телефона: "telefon",
  сим: "sim", карта: "kart", автомобильный: "avtomobil", машины: "avtomobil", госномер: "avtomobil nomre",
  автомобильные: "avtomobil", няня: "daye", грузоперевозки: "yukdasima",
  тракторы: "traktor", телефон: "telefon", телефоны: "telefon", смартфон: "telefon",
  ноутбук: "noutbuk", ноутбуки: "noutbuk", макбук: "macbook", машина: "avtomobil", автомобиль: "avtomobil",
  холодильник: "soyuducu", квартиры: "menzil", велосипед: "velosiped", телевизор: "televizor",
  иксбокс: "xbox", серия: "series", лазерджет: "laserjet", бешик: "besik",
  жбл: "jbl", джибиэл: "jbl", джбл: "jbl", флип: "flip", колонка: "dinamik", колонки: "dinamik",
  ксиаоми: "xiaomi", редми: "redmi", галакси: "galaxy", аифон: "iphone", копия: "kopiya",
  айфон: "iphone", айфоны: "iphone", айпад: "ipad", эппл: "apple", эйрподс: "airpods",
  самсунг: "samsung", хуавей: "huawei", хонор: "honor", сяоми: "xiaomi", нокиа: "nokia",
  сони: "sony", асус: "asus", леново: "lenovo", райзен: "ryzen", интел: "intel",
  про: "pro", плюс: "plus", ультра: "ultra", макс: "max", ноут: "note",
  компьютер: "komputer", компьютеры: "komputer", компьютерный: "komputer", офисный: "ofis",
  экран: "ekran", дисплей: "ekran", чехол: "qab", чехлы: "qab", зарядка: "adapter",
  наушники: "qulaqciq", мышь: "sican", мышка: "sican", клавиатура: "klaviatura",
  память: "yaddas", принтер: "printer", беспроводной: "simsiz",
  тойота: "toyota", тоёта: "toyota", мерседес: "mercedes", бмв: "bmw", хендай: "hyundai",
  форд: "ford", ниссан: "nissan", шевроле: "chevrolet", хонда: "honda", лексус: "lexus",
  тормоз: "eylec", тормозной: "eylec", диски: "disk", колесо: "teker", запчасти: "ehtiyat",
  летние: "yay", зимние: "qis", шины: "sin", двигатель: "muherrik", бензин: "benzin",
  кондиционер: "kondisioner", пылесос: "tozsoran", стиралка: "paltaryuyan", плита: "plite",
  стиральная: "paltaryuyan", посудомоечная: "qabyuyan", стиральный: "paltaryuyan",
  утюг: "utu", чайник: "caydan", мебель: "mebel", кровать: "carpayi", стол: "masa",
  дом: "ev", квартира: "menzil", аренда: "kiraye", снять: "kiraye", комната: "otaq",
  продажа: "satis", участок: "torpaq", ремонт: "temir", баку: "baki", насими: "nesimi",
  объявление: "elan", доставка: "catdirilma", услуги: "xidmet", работа: "is", вакансия: "vakansiya",
  электровелосипед: "elektrik velosiped", кроссовки: "krossovka", тамада: "tamada",
  багажник: "baqaj", бош: "bosch", бизнес: "biznes", ланч: "lanç",
  курьер: "kuryer", водитель: "surucu", учитель: "muellim", свадьба: "toy", ведущий: "aparici",
  детская: "usaq", детский: "usaq", детские: "usaq", коляска: "araba", шахматы: "sahmat",
  чай: "cay", золотой: "qizil", золото: "qizil", часы: "saat", книга: "kitab",
  красный: "qirmizi", черный: "qara", чёрный: "qara", белый: "ag", синий: "goy",
  кг: "kq", гб: "gb", тб: "tb", квт: "kvt", мл: "ml", дюйм: "duym",
};

export function normalizeCyrillic(text: string) {
  if (!/\p{Script=Cyrillic}/u.test(text)) return text;
  return normalizeHomePhrases(text.toLowerCase())
    .replace(/настольный\s+теннис(?!\p{L})/gu, "stolustu tennis")
    .replace(/(стиральная|посудомоечная)\s+машина(?!\p{L})/gu, "$1")
    .replace(/\p{Script=Cyrillic}+/gu, word => Object.hasOwn(russian, word)
      ? russian[word]
      : Array.from(word, letter => cyrillic[letter] ?? letter).join(""));
}

// A single insertion, deletion, replacement or adjacent swap. Keep model
// numbers and short abbreviations exact. No matrix allocation in the hot path.
export function nearWord(left: string, right: string) {
  if (left.length < 4 || right.length < 4 || Math.max(left.length, right.length) < 5
    || Math.abs(left.length - right.length) > 1 || left === right || /\d/.test(left) || /\d/.test(right)) return false;
  if (left.length > right.length) [left, right] = [right, left];
  let i = 0;
  while (i < left.length && left[i] === right[i]) i++;
  if (left.length !== right.length) return left.slice(i) === right.slice(i + 1);
  return left.slice(i + 1) === right.slice(i + 1) ||
    (left[i] === right[i + 1] && left[i + 1] === right[i] && left.slice(i + 2) === right.slice(i + 2));
}
