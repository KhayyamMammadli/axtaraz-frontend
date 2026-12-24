// Fold only equivalent forms. A repair, rental or vacancy must keep its qualifier.
export const serviceSearchTerms: Record<string, string> = {
  kursu: "kurs", kurslar: "kurs", kurslari: "kurs", english: "ingilis",
  xidmeti: "xidmet", xidmetler: "xidmet", xidmetleri: "xidmet",
  temiri: "temir", temirleri: "temir", temizliyi: "temizlik", temizleme: "temizlik",
  yigilmasi: "yigim", yigimi: "yigim", gezdirilmesi: "gezdirme",
  kamerasi: "kamera", kameralari: "kamera", aparicisi: "aparici",
  logo: "loqo", logotip: "loqo", loqotip: "loqo", dizayni: "dizayn",
  qehvexana: "kafe", ustasi: "usta",
  vakansiyasi: "vakansiya", sirgalar: "sirga", etri: "etir",
};

export const russianServiceTerms: Record<string, string> = {
  инглиш: "ingilis", курсы: "kurs", курс: "kurs", английского: "ingilis", английский: "ingilis", язык: "dil",
  квартир: "menzil", холодильников: "soyuducu", холодильника: "soyuducu",
  сборка: "yigim", мебели: "mebel", уборка: "temizlik", офиса: "ofis",
  установка: "qurasdirma", монтаж: "qurasdirma", кондиционера: "kondisioner",
  логотип: "loqo", логотипа: "loqo", дизайн: "dizayn", перевод: "tercume",
  повар: "aspaz", повара: "aspaz", дизайнер: "dizayner", администратор: "administrator",
  золотые: "qizil", серьги: "sirga", духи: "etir", женские: "qadin",
  крем: "krem", для: "ucun", лица: "uz", электронный: "elektron", термометр: "termometr",
};
