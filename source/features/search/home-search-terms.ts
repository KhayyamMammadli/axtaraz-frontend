// Use explicit noun forms. Removing a trailing syllable from every word would change brands.
export const homeSearchTerms: Record<string, string> = {
  caydani: "caydan", caydanlar: "caydan", caydanlari: "caydan", qazanlar: "qazan",
  qapilar: "qapi", qapilari: "qapi", lyustra: "cilciraq", lustra: "cilciraq", cilciragi: "cilciraq",
  dereceolcen: "termometr", termometrler: "termometr",
  mebeli: "mebel", mebeller: "mebel", xalcasi: "xalca",
  biceni: "bicen", bicenler: "bicen",
  velosipedi: "velosiped", velosipedler: "velosiped", samokati: "samokat", samokatlar: "samokat",
  stulu: "stul", stullar: "stul", refi: "ref", besiyi: "besik", besikler: "besik",
  slinqi: "slinq", maneji: "manej", vannasi: "vanna", bileti: "bilet", biletler: "bilet",
  pisikler: "pisik", itler: "it", dovsani: "dovsan", tisbagasi: "tisbaga", ilbizi: "ilbiz",
};

export const russianHomeTerms: Record<string, string> = {
  кухонная: "mətbəx", кухонный: "mətbəx", набор: "dəst", кастрюля: "qazan", кастрюль: "qazan",
  электрический: "elektrik", электрическая: "elektrik", электрочайник: "elektrik çaydanı",
  тебризский: "Təbriz", ковер: "xalça", ковёр: "xalça", ковры: "xalça",
  садовый: "bağ", садовая: "bağ", зонт: "çətir", газонокосилка: "ot biçən",
  настенное: "divar", зеркало: "güzgü", межкомнатная: "otaq", дверь: "qapı",
  люстра: "çilçıraq", полотенце: "dəsmal", полотенца: "dəsmal",
  горный: "dağ", электросамокат: "elektrik samokat", художественная: "bədii", литература: "ədəbiyyat",
  палатка: "çadır", виниловая: "vinil", пластинка: "plastinka", знакомство: "tanışlıq", знакомства: "tanışlıq",
  серьезное: "ciddi", серьёзное: "ciddi", билеты: "bilet", театр: "teatr",
  игрушечный: "oyuncaq", игрушка: "oyuncaq", поезд: "qatar", люлька: "beşik", кроватка: "beşik",
  ночник: "gecə işığı", куртка: "gödəkçə", мальчика: "oğlan", девочки: "qız",
  школьная: "məktəbli", сумка: "çanta", стульчик: "oturacaq", кормления: "qidalanma",
  книжная: "kitab", полка: "rəf", ходунки: "yürütəc", автокресло: "avtomobil oturacağı",
  ванночка: "vanna", слинг: "slinq", горка: "sürüşkən", детское: "uşaq", ростомер: "boyölçən",
  щенок: "bala", алабая: "alabay", британская: "British", кошка: "pişik", кошки: "pişik",
  кот: "pişik", котенок: "pişik balası", котёнок: "pişik balası", канарейка: "kanarya",
  внешний: "xarici", гнездо: "yuva", птиц: "quş", птица: "quş", коза: "keçi",
  ангорский: "angora", кролик: "dovşan", хомяк: "hamster", карабахская: "Qarabağ",
  лошадь: "at", водяная: "su", черепаха: "tısbağa", улитка: "ilbiz",
};

export function normalizeHomePhrases(text: string) {
  return text
    .replace(/(\d)\s*л(?!\p{L})/gu, "$1 litr")
    .replace(/(?<!\p{L})стульчик\s+для\s+кормления(?!\p{L})/gu, "qidalanma oturacağı")
    .replace(/(?<!\p{L})гладильная\s+доска(?!\p{L})/gu, "ütü masası")
    .replace(/(?<!\p{L})постельное\s+бель[её](?!\p{L})/gu, "yataq dəsti")
    .replace(/(?<!\p{L})билеты?\s+в\s+/gu, "bilet ");
}
