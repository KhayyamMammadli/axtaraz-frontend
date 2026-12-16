import type { DiscoveryField } from "./discovery-filters";
import { marketGoods } from "./market-goods";

// Each "Ümumi" child shares the same catalog vocabulary as its parent.
const construction = [10, 38], pet = [11, 39], equipment = [13, 41];
const clothes = [15, 43], beauty = [16, 44], outlet = [19, 47];
const businesses = [23, 51], jewellery = [25, 53], dining = [26, 54];
const groceries = [12, 40, 27, 55];

function sharedFields(categories: number[], ...ids: string[]) {
  return marketGoods.filter(field => ids.includes(field.id)).map(field => ({ ...field, categories }));
}

export const marketSpecialties: DiscoveryField[] = [
  {
    categories: construction, id: "construction_type", label: "Məhsul qrupu", primary: true, choices: {
      concrete: ["Beton avadanlığı", /\b(?:betonqarisdiran|beton (?:qarisdirici|vibrator|cilalama|kesme|nasos))\w*/],
      heating: ["İsitmə", /\b(?:buxari|qizdirici|radiator|kombi|isti doseme)\w*/],
      electrical: ["Elektrik malları", /\b(?:elektrik mallari|kabel|elektrik acar|rozetka|elektrik lovhe|avtomat acar)\w*/],
      ventilation: ["Havalandırma", /\b(?:havalandirma|ventilyasiya|aspirator|ventilyator)\w*/],
      height: ["İskələ və nərdivan", /\b(?:iskele|nerdivan|tikinti lesasi|lesa)\w*/],
      carts: ["İnşaat arabaları", /\b(?:insaat|tikinti|el) arabasi\b/],
      hatch: ["Lyuk və baxış qapısı", /\b(?:kanalizasiya lyuk|baxis qapi|mudaxile qapi)\w*/],
      fittings: ["Qapı və pəncərə", /\b(?<!baxis )(?<!mudaxile )(?:qapi|pencere|darvaza|eyvan susesi|agcaqanad toru)\w*/],
      plumbing: ["Santexnika və sauna", /\b(?:santexnika|sauna|unitaz|dus kabin|qarisdirici kran|su boru|moyka|vanna)\w*/],
      meters: ["Sayğaclar", /\bsaygac\w*/],
      tools: ["Alətlər", /\b(?:alet|drel|perforator|vintbur[au]|laxator|laqonda|misar|cekic)\w*/],
      materials: ["Tikinti materialları", /\b(?:sement|karpic|beton blok|alc[i]?pan|armatur|tikinti materiali|qum|cinqil|dam ortuyu)\b/],
      fixing: ["Qaldırıcı və bərkidicilər", /\b(?:yukqaldirici|telfer|ank[eo]r|bolt|dubel|berkidici)\w*/],
      finish: ["Döşəmə və üzlük", /\b(?:parket|laminat|kafel|metlax|divar (?:kagiz|panel)|keramoqranit|boya)\w*/],
    },
  },
  ...sharedFields(construction, "tool_source"),
  {
    categories: pet, id: "pet_for", label: "Heyvan", primary: true, choices: {
      dog: ["İt", /\b(?:it|itler|itlere|dog|kucuk)\b/],
      cat: ["Pişik", /\b(?:pisik|pisikler|cat|kitten)\w*\b/],
      bird: ["Quş", /\b(?:qus|tutuqusu|kanareyka|goyercin)\w*/],
      fish: ["Balıq", /\b(?:baliq|akvarium)\w*/],
      rodent: ["Gəmirici", /\b(?:xomyak|hamster|gemirici|dovsan|deniz donuzu)\w*/],
      farm: ["Təsərrüfat heyvanı", /\b(?:mal[- ]qara|in[ae]k|qoyun|quzu|toyuq|cuce|keci)\w*/],
    },
  },
  {
    categories: pet, id: "pet_supplies", label: "Məhsul növü", choices: {
      food: ["Yem", /\b(?:yem(?:i|ler|leri)?|quru qida|yas qida|pet food|whiskas|royal canin)\b(?! qab)/],
      home: ["Yuva və qəfəs", /\b(?:yuva|qefes|it dami|pisik evi|akvarium)\w*/],
      travel: ["Daşıma və gəzinti", /\b(?:dasima cantasi|dasiyici canta|xalta|boyunluq|gezinti qayisi)\w*/],
      care: ["Gigiyena", /\b(?:pisik qumu|sampun|darag|daraq|tualet|gigiyena)\w*/],
      play: ["Oyuncaq", /\b(?:oyuncaq|oyuncag|dirnaq yonan|cirmaqlama)\w*/],
      feeder: ["Yem və su qabları", /\b(?:yem|su) qab\w*|\b(?:suluk|yemlik)\w*/],
    },
  },
  ...sharedFields(pet, "feed_form"),
  {
    categories: groceries, id: "grocery_type", label: "Ərzaq növü", primary: true, choices: {
      honey: ["Bal", /\b(?:ari bali|tebii bal|suzme bal|bal|petek bali)\b/],
      tea: ["Çay və qəhvə", /\b(?:cay|qehve|kofe|espresso|coffee)\b/],
      nuts: ["Çərəz və quru meyvə", /\b(?:cerez|quru meyve|qoz|findiq|badam|piste|kismis|qaysi qurusu)\w*/],
      spice: ["Ədviyyatlar", /\b(?:edviyyat|zerdecal|darcin|zeferan|qara istiot|zire)\w*/],
      meat: ["Ət və dəniz məhsulları", /\b(?:et mehsullari|et satilir|eti|baliq|toyuq|krevet|deniz mehsullari|qiyme|kolbasa)\b/],
      drinks: ["İçkilər", /\b(?:icki|meyve siresi|limonad|mineral su|kompot|sire)\w*/],
      produce: ["Meyvə və tərəvəz", /\b(?:meyve|terevez|alma|armud|kartof|pomidor|xiyar|uzum|sogan|porta[gq]al|nar|saftali|ciyelek)\b(?! (?:siresi|murebbesi|qurusu|tursusu))/],
      preserves: ["Mürəbbə və doşab", /\b(?:murebbe|dosab|behmez)\w*/],
      sauces: ["Sirkə və souslar", /\b(?:sirke|sous|ketchup|ketcup|mayonez)\w*/],
      bakery: ["Şirniyyat və un məmulatları", /\b(?:tort|sirniyyat|paxlava|keks|sokolad|corek|un|un memulatlari|sirin corek|pecenye)\b/],
      dairy: ["Süd məhsulları", /\b(?:sud|pendir|qatiq|qaymaq|kefir|sor|ayran|kesmik)(?:u|i|si)?\b/],
      pickles: ["Turşu və şoraba", /\b(?:tursu|soraba)\w*/],
      oil: ["Yağlar", /\b(?:yag|zeytun yagi|gunebaxan yagi|kere yagi|nehre yagi)\b/],
      eggs: ["Yumurta", /\byumurta\w*/],
      dry: ["Taxıl və paxlalılar", /\b(?:duyu|qarabasaq|bugda|lobya|noxud|mer[cj]i|yulaf|bulqur)\b/],
    },
  },
  {
    categories: [...groceries, ...equipment, ...construction, ...clothes, ...beauty, ...pet, ...outlet],
    id: "sale_lot", label: "Satış forması", choices: {
      bulk: ["Topdan", /\b(?:topdan|topdansatis|topdan satis|optom)\b(?! (?:yox|deyil|satilmir))/],
      retail: ["Pərakəndə", /\b(?:perakende|tek tek|ededle)\b(?! (?:yox|deyil|satilmir))/],
    },
  },
  ...sharedFields(groceries, "coffee"),
  {
    categories: equipment, id: "equipment_use", label: "Avadanlığın təyinatı", primary: true, choices: {
      storage: ["Anbar", /\b(?:anbar|palet|paletdar|rokla|forklift)\w*/],
      workshop: ["Avtoservis", /\b(?:avtoservis|teker temiri|avto qaldirici|balans aparati)\w*/],
      wash: ["Avtoyuma", /\b(?:avtoyuma|avto yuma|moyka aparati)\w*/],
      games: ["Əyləncə", /\b(?:eylence|attraksion|oyun avtomati|bilyard)\w*/],
      cash: ["Kassa", /\b(?:kassa|pos[- ]?terminal|fiskal printer)\w*/],
      store: ["Mağaza", /\b(?:magaza|vitrin|mal refi|market refi)\w*/],
      office: ["Ofis", /\b(?:ofis|kagizdograyan|sreder)\w*/],
      printing: ["Poliqrafiya", /\b(?:poliqrafiya|cap masini|plotter|laminator|metbee)\w*/],
      salon: ["Gözəllik salonu", /\b(?:salon|berber|gozellik|manikur)\w*/],
      sign: ["Reklam lövhələri", /\b(?:reklam lovhe|isiqli lovhe|reklam tablosu)\w*/],
      restaurant: ["Restoran və kafe", /\b(?:restoran|kafe|doner aparati|pizza sobasi|kofe masini|metbex avadanli[gq])\w*/],
      factory: ["İstehsal və sənaye", /\b(?:istehsal|senaye|dezgah|qablasdirma|sex avadanli[gq])\w*/],
      cooling: ["Soyuducu", /\b(?:soyuducu|dondurucu|soyu[dt]ma kamerasi)\w*/],
      cleaning: ["Təmizlik", /\b(?:temizlik|dosemeyuyan|xalcayuyan)\w*/],
      medical: ["Tibbi", /\b(?:tibbi|stomatoloji|klinika)\w*/],
      scale: ["Ticarət tərəziləri", /\b(?:terezi|elektron cek[i])\w*/],
      waste: ["Tullantı qabları", /\b(?:tullanti|zibil) (?:qab|qutu|konteyner)\w*/],
      farming: ["Kənd təsərrüfatı", /\b(?:kend teserrufati|sudsagan|inkubator|yemuyuden)\w*/],
      kiosk: ["Köşk", /\b(?:kosk|budka|kiosk)\w*/],
    },
  },
  {
    categories: equipment, id: "equipment_deal", label: "Əməliyyat", choices: {
      rent: ["İcarə", /\b(?:icareye verilir|icaresi|kirayeye verilir)\b/],
      sale: ["Satış", /\b(?:satilir|satisi|satisa cixarilir)\b/],
    },
  },
  {
    categories: clothes, id: "apparel_for", label: "Kim üçün", primary: true, choices: {
      women: ["Qadın", /\b(?:qadin|xanim|kadin|women)\w*/], men: ["Kişi", /\b(?:kisi|beyler|erkek|men)\b/],
      children: ["Uşaq", /\b(?:usaq|usag|korpe|qiz ucun|oglan ucun|kids)\w*/], unisex: ["Uniseks", /\b(?:uniseks|unisex)\b/],
    },
  },
  {
    categories: clothes, id: "apparel_type", label: "Geyim növü", choices: {
      dress: ["Don və ətək", /\b(?:don|donu|donlar|etek|etekler|ziyafet geyimi)\b/],
      outer: ["Üst geyimi", /\b(?:palto|kurtka|godekce|plash|pencek|jaket|jilet)\w*/],
      tops: ["Köynək və futbolka", /\b(?:koynek|koyney|futbolka|bluz|sviter|kofta|hudi)\w*/],
      pants: ["Şalvar və şort", /\b(?:salvar|cins|sort|leggins)\b/],
      suit: ["Kostyum və dəst", /\b(?:kostyum|dest geyim|geyim desti)\w*/],
      bridal: ["Gəlinlik", /\b(?:gelinlik|gelin paltari)\w*/],
      sports: ["İdman geyimi", /\b(?:idman geyimi|idman desti|treninq geyimi|forma desti)\w*/],
      shoes: ["Ayaqqabı", /\b(?:ayaqqabi|krossovka|ket|sandal|cekme|buts)\w*/],
    },
  },
  {
    categories: clothes, id: "apparel_size", label: "Ölçü", choices: {
      xs: ["XS", /\bxs\b/], s: ["S", /\b(?:olcu(?:su)?[ :]+s|s (?:olcu|razmer))\b/],
      m: ["M", /\b(?:olcu(?:su)?[ :]+m|m (?:olcu|razmer))\b/],
      l: ["L", /\b(?:olcu(?:su)?[ :]+l|l (?:olcu|razmer))\b/],
      xl: ["XL", /\bxl\b/], xxl: ["XXL", /\b(?:xxl|2xl)\b/], xxxl: ["3XL+", /\b(?:x{3,}l|[3-9]xl)\b/],
    },
  },
  ...sharedFields(clothes, "fabric", "goods_color"),
  {
    categories: beauty, id: "beauty_type", label: "Məhsul növü", primary: true, choices: {
      oral: ["Ağız baxımı", /\b(?:dis fircasi|dis mecunu|irriqator|agiz yaxalayici)\w*/],
      slimming: ["Arıqlama vasitələri", /\bariqlama\w*/], fragrance: ["Ətir", /\b(?:etir(?:ler\w*)?|etri(?:yyat\w*)?|parfum(?:u|ler\w*)?|duhi|eau de (?:parfum|toilette|cologne))\b/],
      dryer: ["Fen və saç formalaşdırıcı", /\b(?:fen|sac qurudan|sac duzlesdirici|sac buran|stayler)\b/],
      makeup: ["Makiyaj", /\b(?:makiyaj|pomada|tonal krem|tus|layner|kirpik boyasi|goz kolgesi|kosmetika)\w*/],
      devices: ["Kosmetoloji aparat", /\b(?:kosmetoloji|kosmetologiya|hidrafasial|hydrafacial|lazer aparati)\w*/],
      intimate: ["İntim baxım", /\b(?:lubrikant|intim gel)\w*/],
      massage: ["Masaj cihazı", /\bmasaj (?:aparat|cihaz|alet|yasti[gq])\w*/],
      hair: ["Saç baxımı", /\b(?:sampun|sac (?:balzam|krem|boya|mask|serum|yag|qullu[gq]))\w*/],
      health: ["Sağlamlıq üçün", /\b(?:saglamliq ucun|saglamliq mehsul)\w*/],
      shaving: ["Təraş və epilyasiya", /\b(?:teras|epilyator|trimmer|uzqirxan)\w*/],
      face: ["Üz baxımı", /\b(?:uz (?:ucun )?(?:nemlendirici )?(?:krem|maska|serum|yuma|tonik)|micelyar|misel[ly]ar)\w*/],
      body: ["Bədən baxımı", /\b(?:beden|vucud|dus) (?:krem|gel|losyon|skrab)\w*/],
      nails: ["Manikür və pedikür", /\b(?:manikur|pedikur|gel lak|dirnaq)\w*/],
    },
  },
  ...sharedFields(beauty, "fragrance", "volume_ml"),
  {
    categories: outlet, id: "outlet_group", label: "Məhsul qrupu", primary: true, choices: {
      apparel: ["Geyim", /\b(?:geyim|paltar|kurtka|koynek|don|salvar)\w*/],
      shoes: ["Ayaqqabı", /\b(?:ayaqqabi|krossovka|cekme)\w*/],
      accessories: ["Aksesuarlar", /\b(?:canta|kemer|saat|aksesuar)\w*/],
      tech: ["Elektronika", /\b(?:elektronika|telefon|noutbuk|televizor|planset|iphone)\w*/],
      house: ["Ev üçün", /\b(?:mebel|ev esya|divan|soyuducu|paltaryuyan|metbex)\w*/],
    },
  },
  {
    categories: outlet, id: "outlet_reason", label: "Endirim səbəbi", choices: {
      stock: ["Stok qalığı", /\b(?:stok qaligi|son eded|anbar qaligi|sezon sonu)\b/],
      display: ["Vitrin nümunəsi", /\b(?:vitrin (?:numunesi|mali)|vitrinden)\b/],
      packing: ["Qablaşdırma zədəsi", /\b(?:qutu|qablasdirma)(?:su|si)? (?:zedeli|ezilib|cirilib)\w*/],
      defect: ["Kiçik qüsur", /\b(?:kicik qusur|xirda qusur|cizigi var|xirda ciziq)\w*/],
    },
  },
  { categories: outlet, id: "outlet_discount", label: "Endirim", unit: "%", measure: /\b([1-9]\d?|100)\s*%\s*(?:endirim|guzest)\b/ },
  {
    categories: businesses, id: "enterprise_type", label: "Fəaliyyət sahəsi", primary: true, choices: {
      dining: ["İaşə", /\b(?:restoran|kafe|qehvexana|donerxana|cay evi|cayxana|fast food|pizzeriya)\w*/],
      shop: ["Ticarət", /\b(?:magaza|dukan|market|butik|kosk)\w*/],
      service: ["Avtoservis və avtoyuma", /\b(?:avtoservis|avtoyuma|teker temiri)\w*/],
      salon: ["Gözəllik salonu", /\b(?:gozellik salonu|berberxana|spa salonu)\w*/],
      production: ["İstehsal", /\b(?:istehsal|sex|fabrik|zavod)\w*/],
      online: ["Onlayn biznes", /\b(?:onlayn|online|internet magaza|internet biznes|e[- ]commerce)\w*/],
      agriculture: ["Kənd təsərrüfatı", /\b(?:ferma|istixana|heyvandarliq|qusculuq)\w*/],
      learning: ["Təhsil", /\b(?:tedris merkezi|telim merkezi|usaq bagcasi|hazirliq kursu)\b/],
    },
  },
  {
    categories: businesses, id: "enterprise_assets", label: "Qiymətə daxildir", choices: {
      stock: ["Mal qalığı", /\b(?:mal qaligi|mal ehtiyati) (?:ile|daxil(?:dir)?)\b(?! (?:deyil|yox|satilmir))/],
      equipment: ["Avadanlıq", /\b(?:avadanliqla|avadanliqlarla|avadanliq(?:lar)? (?:ve mebel )?(?:daxil(?:dir)?|ile))\b(?! (?:deyil|yox|satilmir))/],
      premises: ["Obyekt", /\b(?:obyektle birlikde|obyekt daxil(?:dir)?|obyektle birge)\b(?! (?:deyil|yox))/],
    },
  },
  {
    categories: [24, 52], id: "medical_setting", label: "İstifadə yeri", choices: {
      home: ["Ev", /\b(?:evde istifade|ev seraitinde|ev ucun)\b/],
      clinic: ["Klinika", /\b(?:klinika ucun|xestexana ucun|klinik istifade|stasionar istifade)\b/],
    },
  },
  {
    categories: jewellery, id: "jewel_type", label: "Zinət əşyası", primary: true, choices: {
      sets: ["Dəst", /\b(?:dest|komplekt|qarnitur)\b/], earrings: ["Sırğa", /\b(?:sirga|kupe)\w*/],
      ring: ["Üzük", /\b(?:uzuk|uzuy|nikah uzuyu)\w*/], bracelet: ["Bilərzik", /\b(?:bilerzik|qolba[gq]|braslet)\w*/],
      chain: ["Sep", /\b(?:sep|sepi|zencir|zenciri)\b/], necklace: ["Boyunbağı", /\b(?:boyunbagi|kolye)\w*/],
      pendant: ["Kulon və şarm", /\b(?:kulon|sarm|asilqan)\w*/], bead: ["Muncuq", /\bmuncuq\w*/],
      stone: ["Qiymətli daş", /\b(?:brilyant|brilliant|almaz|zumrud|yaqut|sapfir|qiymetli das)\w*/],
      cuff: ["Qol düyməsi", /\b(?:zaponka|qol duymesi)\w*/], piercing: ["Pirsinq", /\bpirsinq\w*/],
    },
  },
  {
    categories: jewellery, id: "gold_fineness", label: "Əyar", choices: {
      "375": ["375", /\b(?:375 (?:eyar(?:li)?|prob(?:lu)?)|9 ?k)\b/], "583": ["583", /\b583 (?:eyar(?:li)?|prob(?:lu)?)\b/],
      "585": ["585", /\b(?:585 (?:eyar(?:li)?|prob(?:lu)?)|14 ?k)\b/], "750": ["750", /\b(?:750 (?:eyar(?:li)?|prob(?:lu)?)|18 ?k)\b/],
      "916": ["916", /\b(?:916 (?:eyar(?:li)?|prob(?:lu)?)|22 ?k)\b/], "999": ["999", /\b(?:999 (?:eyar(?:li)?|prob(?:lu)?)|24 ?k)\b/],
    },
  },
  { categories: jewellery, id: "jewel_weight", label: "Çəki", unit: "q", measure: /\b(\d{1,4}(?:[.,]\d{1,3})?)\s*(?:qram(?:dir)?|qr|q|gr|g)\b/ },
  {
    categories: dining, id: "venue_type", label: "Məkan növü", primary: true, choices: {
      restaurant: ["Restoran", /\brestoran\w*/], cafe: ["Kafe", /\b(?:kafe|cafe|coffee shop|kofesop)\b/],
      tea: ["Çay evi", /\b(?:cay evi|cayxana)\w*/], fast: ["Fast food", /\b(?:fast[- ]food|donerxana|burger|pizzeriya)\w*/],
      bakery: ["Şirniyyat evi", /\b(?:sirniyyat evi|konditer|patisserie|corek evi)\w*/],
      banquet: ["Banket zalı", /\b(?:banket zali|sadliq sarayi|toy zali)\b/],
    },
  },
  {
    categories: dining, id: "cuisine", label: "Mətbəx", choices: {
      local: ["Azərbaycan", /\b(?:milli metbex|azerbaycan metbex|azerbaycan yemek|kabab|dolma|plov)\w*/],
      turkish: ["Türk", /\b(?:turk metbex|turk yemek|lahmacun|pide)\w*/],
      italian: ["İtalyan", /\b(?:italyan metbex|pizza|pasta|lazanya)\w*/],
      asian: ["Asiya", /\b(?:asiya metbex|yapon metbex|cin metbex|susi|sushi|ramen|wok)\w*/],
      georgian: ["Gürcü", /\b(?:gurcu metbex|xacapuri|gurcu xengeli)\w*/],
    },
  },
  { categories: dining, id: "venue_capacity", label: "Tutum", unit: "nəfər", integer: true, measure: /\b(\d{1,4})\s*(?:neferlik|yerlik)\b/ },
  {
    categories: [28], id: "recreation", label: "Fəaliyyət", primary: true, choices: {
      gym: ["Fitnes", /\b(?:fitnes|trenajor|qacis lenti|qantel|velotrenajor|idman zali|tatami)\w*/],
      bikes: ["Velosiped", /\b(?:velosiped|velosipedi|velosipedler|velosiped ucun)\b/],
      electric: ["Elektrik nəqliyyatı", /\b(?:elektrosamokat|elektrik velosiped|elektrikli skuter|giroskuter)\w*/],
      football: ["Futbol", /\b(?:futbol|buts|futzal)\w*/], swimming: ["Üzgüçülük", /\b(?:uzguculuk|uzme|uzgucu)\w*/],
      racket: ["Tennis və badminton", /\b(?:tennis|badminton|raketka|padel)\w*/],
      hiking: ["Turizm və düşərgə", /\b(?:cadir|kampinq|camping|yuxu tulumu|turizm|dagciliq)\w*/],
      music: ["Musiqi", /\b(?:musiqi|piano|gitara|skripka|sintezator|na[gq]ara)\w*/],
      games: ["Masaüstü oyunlar", /\b(?:sahmat|nerd|monopoliya|masaustu oyun|domino|bilyard)\w*/],
      events: ["Tədbirlər", /\b(?:konsert|festival|bilet|teatr|kinoteatr)\w*/],
    },
  },
  ...sharedFields([28], "ticket_format", "wheel_inch"),
];
