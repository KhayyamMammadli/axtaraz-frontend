import { categoryChildren } from "@/features/listings/catalog-tree";
import { postingTopics } from "@/features/listings/catalog-additions";
import { discoveryDetails } from "./discovery-details";
import type { CatalogCategory } from "@/features/listings/catalog-tree";
import { normalizeCatalogText } from "./catalog-option-matching";

// A shortcut narrows an existing public category. It is never sent as an invented category ID.
type Topic = [root: number, category: number, key: string, label: string, evidence: RegExp];
// A specific match such as "sürətlər qutusu" must also satisfy its broader topic.
export const detailsByTopic: Record<string, string> = {
  parts: "system", engine: "engine_part", commercial: "commercial_type",
  "phone-cases": "phone_accessory", "phone-parts": "phone_part", instruments: "instrument",
  aquarium: "aquarium", medical: "medical", stationery: "stationery", farm: "farm",
  "toy-transport": "toy_transport", scooters: "electric_transport", doors: "door_type",
  cleaning: "cleaning_product", wedding: "wedding_item", strollers: "stroller_part",
  candidates: "role", software: "software_type", office: "office_device",
};

function includeDetails([root, category, key, title, pattern]: Topic): Topic {
  const detail = discoveryDetails.find(field => field.id === detailsByTopic[key]);
  if (!detail?.choices) return [root, category, key, title, pattern];
  const sources = Object.values(detail.choices).map(([, re]) => re.source);
  return [root, category, key, title, new RegExp([pattern.source, ...sources].join("|"))];
}

const additions: Record<string, RegExp> = {
  drones: /\b(?:dron|drone|kvadrokopter|mavic)\w*\b/,
  campers: /\b(?:karavan|avtoev|tekerli ev|kemper|kamper|avtokemper|motorhome)\w*\b/,
  "e-scooters": /\b(?:elektrik(?:li)? (?:samokat|skuter)|elektro ?(?:samokat|skuter))\w*\b/,
  "e-bikes": /\b(?:elektrik(?:li)? velosiped|elektro ?velosiped|e bike)\w*\b/,
};

const definitions: Topic[] = [
  [3, 79, "rooms", "Otaq kirayəsi", /\b(?:kiraye(?:ye)? otaq|otaq (?:kiraye|yoldasi|verilir)|otaq ucun kiraye|bir otaq kiraye|otaq axtariram)\w*\b/],
  [3, 82, "commercial", "Kommersiya obyektləri", /\b(?:anbar|emalatxana|restoran|kafe|otel|hostel|istehsalat|butov bina)\w*\b/],
  [2, 2, "phone-cases", "Telefon aksesuarları", /\b(?:kabro|power ?bank|adapter|telefon (?:qabi|uzu|aksesuari|tutacagi|ucun tripod)|qoruyucu suse|sarj cihazi|stilus|stabilizator|magsafe qabi)\w*\b/],
  [2, 2, "phone-parts", "Telefon ehtiyat hissələri", /\b(?:iphone|samsung|xiaomi|telefon|redmi)\b.{0,40}\b(?:ekrani|ana platasi|akkumulyatoru|batareyasi|displeyi|ehtiyat hissesi)\b/],
  [2, 74, "office", "Ofis texnikası", /\b(?:kagiz dograyan|sreder|laminator|printer|skaner|suretcoxaldan)\w*\b/],
  [1, 56, "parts", "Avtomobilin sistemləri", /\b(?:muherrik|isiqlandirma|fara|kuzov|asqi|eylec|elektrik|soyutma|radiator|amortizator|bufer|bamper|starter|generator|transmissiya)\w*\b/],
  [1, 56, "engine", "Mühərrik detalları", /\b(?:muherrik|porsen|turbo|klapan|qrm|zencir|dirsekli val|silindr)\w*\b/],
  [1, 56, "wheels", "Şinlər, disklər və təkərlər", /\b(?:sin|teker|lastik|rezin|(?<!eylec )(?<!tormoz )disk)(?:ler|lar|i|leri|lari|in|inin)?\b/],
  [8, 118, "custom", "Sifarişlə mebel", /\b(?:sifarisle|sifaris esasinda|sifarisi|olcuye uygun)\b/],
  [8, 118, "salon", "Salon və tibbi mebel", /\b(?:gozellik salonu|berber|tibbi|klinika|stomatoloq|salon ucun)\w*\b/],
  [8, 118, "restaurant", "Restoran mebeli", /\b(?:restoran|kafe|banket)\w*\b/],
  [8, 8, "stationery", "Ofis ləvazimatları", /\b(?:qovlu[qg]|(?:yazi|marker|maqnitli) lovhe|stepler|zimbalayici|masaustu dest|defterxana)\w*\b/],
  [8, 127, "cleaning", "Məişət kimyası", /\b(?:yuyucu|temizleyici|dezinfeksiya|qoxulandiri\w+|ayaqqabi kremi|yuma vasiteleri|yuyucu toz)\w*\b/],
  [8, 119, "doors", "Qapı və hissələri", /\b(?:qapi|kilid|qapi destekleri)\w*\b/],
  [17, 129, "scooters", "Şəxsi elektrik nəqliyyatı", /\b(?:elektrik(?:li)? samokat|elektrosamokat|giroskuter|monoteker|elektrik(?:li)? skuter)\w*\b/],
  [17, 132, "instruments", "Milli musiqi alətləri", /\b(?:tar|saz|kamanca|nagara|zurna|tutek|qaval|balaban|ud)\b/],
  [17, 133, "literature", "Kitablar mövzu üzrə", /\b(?:kitab|test toplusu|bedii|edebiyyat|roman|luget|ensiklopediya|komiks|manqa|derslik)\w*\b/],
  [21, 139, "textbooks", "Dərsliklər", /\b(?:derslik|dersliyi|sinif|test toplusu)\w*\b/],
  [6, 6, "wedding", "Toy geyimi və aksesuarları", /\b(?:gelinlik|bey kostyumu|toy geyim\w*|xonca|duvaq|gelin ayaqqabisi|gelin aksesuari)\w*\b/],
  [18, 165, "restaurant-jobs", "Restoran vakansiyaları", /\b(?:aspaz|ofisiant|barista|restoran|kafe|kababci)\w*\b/],
  [18, 165, "couriers", "Çatdırılma və sürücü vakansiyaları", /\b(?:surucu|kuryer|motokuryer|taksi)\w*\b/],
  [18, 166, "candidates", "Namizədlər vəzifə üzrə", /\b(?:surucu|kuryer|aspaz|ofisiant|barista|administrator|muhasib|satici)\w*\b/],
  [4, 110, "handmade", "Sifarişlə əl işləri", /\b(?:el isleri|el isi|sifarisle (?:portret|toxunma|suvenir|buket))\w*\b/],
  [4, 110, "tailoring", "Dərzi xidməti", /\b(?:derzi|paltar tikis|geyim temir)\w*\b/],
  [4, 110, "ceremonies", "Mərasim xidmətləri", /\b(?:merasim|yas cadiri)\w*\b/],
  [22, 157, "aquarium", "Akvarium avadanlığı", /\b(?:kompressor|filtr|isiq|nasos|qizdirici|dekor)\w*\b/],
  [22, 159, "farm", "Təsərrüfat heyvanları", /\b(?:mal qara|inek|dana|quzu|qoyun|keci|ari ailesi|toyuq|ordek|hinduska|buzov)\w*\b/],
  [4, 85, "food-machines", "Restoran avadanlığı", /\b(?:doner|xemiryoguran|pese[kg]ar soba|qril|buz aparati|restoran avadanligi)\w*\b/],
  [4, 85, "industrial", "İstehsal avadanlığı", /\b(?:dezgah|frez|cnc|lazer kesim|istehsal xetti)\w*\b/],
  [4, 85, "software", "Biznes proqramları", /\b(?:proqram teminati|kassa proqrami|erp|crm|muhasibat proqrami|1c)\b/],
  [21, 141, "strollers", "Uşaq arabaları və hissələri", /\b(?:araba|araba[sn]i|kolyaska|yagmurluq|gezinti arabasi|ekizler)\w*\b/],
  [21, 137, "toy-transport", "Oyuncaq nəqliyyat", /\b(?:qatar|teyyare|gemi|motosiklet|oyuncaq masin|ekskavator)\w*\b/],
  [24, 24, "medical", "Tibbi cihazlar və hərəkət vasitələri", /\b(?:elil arabasi|tekerli oturacaq|esitme cihazi|nebul[ai]zer|qlukometr|termometr|tonometr|asa|qoltuqagaci)\w*\b/],
  [0, 0, "free", "Pulsuz verilən əşyalar", /\b(?:pulsuz (?:verirem|verilir|goturun|paylayiram)|hediyye (?:edirem|verirem)|temennasiz|temennasiz verilir)\b/],
];

for (const item of postingTopics) {
  const pattern = additions[item.key];
  if (pattern) definitions.push([item.id === 29 ? 1 : 2, item.id, item.key, item.title, pattern]);
}

export const topics = definitions.map(includeDetails);

export function topicHref(topic: Topic) {
  const [, category, key] = topic;
  if (key === "wheels") return "/full-search?category=56&a10=4050";
  const params = new URLSearchParams();
  if (category) params.set("category", String(category));
  params.set("adx_topic", key);
  return `/full-search?${params}`;
}

export function topicLinks(root: number): CatalogCategory[] {
  return topics.flatMap((topic, i) => topic[0] === root ? [{
    id: -(i + 1), title: topic[3], count: 0, children: [], href: topicHref(topic), topicKey: topic[2], iconId: topic[1], photoKey: `topic-${topic[2]}`,
  }] : []);
}

export function withTopicLinks(roots: CatalogCategory[]) {
  return [...roots.map(root => {
    const shortcuts = topicLinks(root.id);
    const named = categoryChildren(root.children);
    const primary = [1, 2, 3].includes(root.id) ? shortcuts : [];
    return { ...root, children: categoryChildren([...named.slice(0, 2), ...primary, ...named.slice(2),
      ...shortcuts.filter(item => !primary.includes(item))]) };
  }), ...topicLinks(0)];
}

export function matchingTopics(term: string, category?: string) {
  const text = normalizeCatalogText(term);
  if (text.length < 2) return [];
  return topics.filter(([root, id, key, label, test]) => {
    if (category && ![root, id].includes(Number(category))) return false;
    // A tractor is a toy only if the visitor has explicitly chosen the toy context.
    if (key === "toy-transport" && !category && !/\b(?:oyuncaq|usaq|pultlu)\w*/.test(text)) return false;
    return normalizeCatalogText(label).includes(text) || test.test(text);
  }).slice(0, 4);
}
