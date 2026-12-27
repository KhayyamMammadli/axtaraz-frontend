// Keys are single normalized tokens after transliteration. Use the same root
// for the listing and query so the order of the words remains unrestricted.
export const transportSearchTerms: Record<string, string> = {
  // Vehicles and replacement parts
  mototsikl: "motosiklet", motosikl: "motosiklet", yamaxa: "yamaha",
  masini: "avtomobil", masinlari: "avtomobil", avtomobili: "avtomobil",
  hissesi: "hisse", hisseleri: "hisse", ayaqaltisi: "ayaqalti", ayaqaltilari: "ayaqalti",
  alyuminievaya: "aluminium", lodka: "qayiq",
  tranzit: "transit",
  // Electronics
  kabura: "qab", cexol: "qab", qabi: "qab", eyr: "air",
  fotoapparat: "fotoaparat", fotokamera: "fotoaparat",
  kenon: "canon", votc: "watch", uotc: "watch",
  lodjitek: "logitech", lodjitex: "logitech", nastolniy: "masaustu",
  leyzerdjet: "laserjet", lazerjet: "laserjet", rayzen: "ryzen",
  // Homes, rooms and plots
  komnati: "otaq", komnat: "otaq", komnatnaya: "otaqli",
  sotok: "sot", mardakyan: "merdekan",
};
