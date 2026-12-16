import type { DiscoveryField } from "./discovery-filters";

// Patterns receive accent-folded listing text. The only capturing group of a
// measurement is its value. Never infer specifications from a brand or model.
const appliances = [117, 37, 9];
const childProducts = [141, 146, 147];

function mobileOs(category: 65 | 78): DiscoveryField {
  const platforms: NonNullable<DiscoveryField["choices"]> = category === 65 ? {
    hyper: ["HyperOS", /\bhyper ?os\b/], kai: ["KaiOS", /\bkai ?os\b/], symbian: ["Symbian", /\bsymbian\b/],
  } : { fire: ["Fire OS", /\bfire ?os\b/] };
  return {
    categories: category === 65 ? [5, 33, 65] : [category], id: "os", label: "Əməliyyat sistemi", choices: {
      android: ["Android", /\bandroid\b/],
      ios: category === 65 ? ["iOS", /\bios\b/] : ["iPadOS / iOS", /\b(?:ios|ipados)\b/],
      harmony: ["HarmonyOS", /\bharmony ?os\b/],
      ...platforms,
    },
  };
}

const decimal = String.raw`(\d{1,5}(?:[.,]\d{1,2})?)`;
const range = String.raw`\s*[-–—]\s*`;
const notDenied = String.raw`(?![- ]?(?:siz|(?:desteyi |funksiyasi )?yox(?:dur)?|deyil|destekle(?:mir|nmir)|movcud deyil|islemir)\b)`;

function feature(pattern: RegExp): RegExp {
  return new RegExp(`(?:${pattern.source})${notDenied}`);
}

function energyClass(code: string) {
  // A, A+, A++ and A+++ must be mutually exclusive. Plain letters need
  // context to avoid treating a model name or a USB port as an energy rating.
  const prefix = code.includes("+") ? "" : String.raw`(?:enerji(?: serfiyyati(?:nin)?)?(?: sinfi| klassi)?|sinif|class)\s*[:=-]?\s*`;
  return new RegExp(String.raw`\b${prefix}${code.replaceAll("+", "\\+")}(?![+\w])`);
}

export const technicalFields: DiscoveryField[] = [
  {
    categories: [165, 166], id: "salary_period", label: "Maaş dövrü", primary: true,
    choices: {
      hourly: ["Saatlıq", /\b(?:saat(?:liq|a)|her saat) (?:maas|odenis|emek ?haqqi|\d+)|(?:\b(?:azn|manat)|₼)\s*\/?\s*saat\b/],
      daily: ["Günlük", /\b(?:gunluk|gundelik|gune) (?:maas|odenis|emek ?haqqi|\d+)|(?:\b(?:azn|manat)|₼)\s*\/?\s*gun\b/],
      monthly: ["Aylıq", /\b(?:ayliq|aya) (?:maas|odenis|emek ?haqqi|\d+)|(?:\b(?:azn|manat)|₼)\s*\/?\s*ay\b/],
    },
  },
  {
    categories: [65, 76, 78], id: "features", label: "Funksiyalar", choices: {
      nfc: ["NFC", feature(/\bnfc\b/)],
      fingerprint: ["Barmaq izi", feature(/\b(?:barmaq izi|touch id)\b/)],
      face: ["Üz tanıma", feature(/\b(?:face id|uz tanima|uz taninmasi)\b/)],
      wireless: ["Simsiz şarj", feature(/\b(?:simsiz sarj|wireless charging|magsafe)\b/)],
      esim: ["eSIM", feature(/\be[- ]?sim\b/)],
    },
  },
  { categories: [65, 68, 76, 78], id: "battery", label: "Batareya tutumu", measure: /\b(\d{2,6})\s*(?:mah|ma[·/ ]saat)\b/, unit: "mAh", integer: true },
  mobileOs(65), mobileOs(78),
  {
    categories: [5, 33, 65], id: "mobile_network", label: "Mobil şəbəkə", choices: {
      "5g": ["5G", feature(/\b5g\b/)], "4g": ["4G / LTE", feature(/\b(?:4g|lte)\b/)], "3g": ["3G", feature(/\b3g\b/)],
    },
  },
  { categories: [65, 76, 78], id: "diagonal", label: "Ekran diaqonalı", measure: /\b(\d{1,2}(?:[.,]\d{1,2})?)\s*(?:duym\b|inch(?:es)?\b|["”″])/, unit: "düym" },
  { categories: [65, 75, 78], id: "camera_mp", label: "Kamera", measure: /\b(\d{1,3}(?:[.,]\d)?)\s*(?:mp|mpx|meqapiksel)\b/, unit: "MP" },
  {
    categories: [65, 66, 67, 68, 69, 78], id: "connector", label: "Port", choices: {
      "usb-c": ["USB-C", feature(/\b(?:usb[- ]?(?:type[- ]?)?c|type[- ]?c)\b/)],
      micro: ["Micro-USB", feature(/\bmicro[- ]?usb\b/)],
      "usb-a": ["USB-A", feature(/\busb[- ]?a\b/)], lightning: ["Lightning", feature(/\blightning\b/)],
      hdmi: ["HDMI", feature(/\bhdmi\b/)], dp: ["DisplayPort", feature(/\bdisplay ?port\b/)],
      jack: ["3,5 mm", feature(/\b3[.,]5\s*mm\b/)],
    },
  },
  {
    categories: [65, 69, 76, 78], id: "display_panel", label: "Ekran texnologiyası", choices: {
      amoled: ["AMOLED", /\bamoled\b/], oled: ["OLED", /\boled\b/], ips: ["IPS", /\bips\b/],
      lcd: ["LCD", /\blcd\b/], mini: ["Mini LED", /\bmini[- ]?led\b/],
    },
  },
  {
    categories: [65, 69, 70, 75, 78], id: "definition", label: "Qətnamə", choices: {
      hd: ["HD", /\b(?:(?<!full[ -])hd|720p|1280\s*[x×]\s*720)\b/], fhd: ["Full HD", /\b(?:fhd|full[- ]?hd|1080p|1920\s*[x×]\s*1080)\b/],
      qhd: ["QHD / 2K", /\b(?:qhd|2k|1440p|2560\s*[x×]\s*1440)\b/],
      uhd: ["4K", /\b(?:4k|2160p|3840\s*[x×]\s*2160)\b/], "8k": ["8K", /\b(?:8k|4320p|7680\s*[x×]\s*4320)\b/],
    },
  },
  { categories: [65, 69, 72, 78], id: "frequency", label: "Yenilənmə tezliyi", measure: /\b(\d{2,3})\s*hz\b/, unit: "Hz", integer: true },
  {
    categories: [69], id: "laptop_kind", label: "Noutbuk növü", choices: {
      ultrabook: ["Ultrabuk", /\bultrab(?:uk|ook)\b/], netbook: ["Netbuk", /\bnetb(?:uk|ook)\b/],
      convertible: ["Transformer", /\b(?:transformer|convertible|2[- ]in[- ]1)\b/],
    },
  },
  {
    categories: [69], id: "laptop_use", label: "Təyinat", choices: {
      gaming: ["Oyun", /\b(?:gaming|geymer|oyun ucun|oyun noutbuku)\b/],
      work: ["İş və ofis", /\b(?:ofis|is ucun|biznes sinfi)\b/], study: ["Təhsil", /\b(?:ders|tehsil|telebe\w*) ucun\b/],
    },
  },
  {
    categories: [7, 35, 69, 77], id: "computer_os", label: "Əməliyyat sistemi", choices: {
      windows: ["Windows", /\b(?:windows|win ?1[01])\b/], macos: ["macOS", /\bmac ?os\b/],
      linux: ["Linux", /\b(?:linux|ubuntu|debian)\b/], dos: ["FreeDOS", /\bfree ?dos\b/],
    },
  },
  {
    categories: [7, 35, 67, 69, 77], id: "drive_type", label: "Yaddaş qurğusu", choices: {
      ssd: ["SSD", /\b(?:ssd|nvme)\b/], hdd: ["HDD", /\bhdd\b/], emmc: ["eMMC", /\bemmc\b/],
    },
  },
  {
    categories: [7, 35, 67, 69, 77], id: "ram_type", label: "RAM növü", choices: {
      ddr3: ["DDR3", /\b(?:lp)?ddr[- ]?3l?\b/], ddr4: ["DDR4", /\b(?:lp)?ddr[- ]?4x?\b/], ddr5: ["DDR5", /\b(?:lp)?ddr[- ]?5x?\b/],
    },
  },
  { categories: [7, 35, 67, 69, 77], id: "core_count", label: "Prosessor nüvələri", measure: /\b(\d{1,2})[- ]*(?:nuveli|nuve|cores?)\b/, integer: true },
  { categories: [67], id: "response", label: "Reaksiya müddəti", measure: /\b(\d{1,2}(?:[.,]\d)?)\s*ms\b/, unit: "ms" },
  { categories: [67], id: "brightness", label: "Parlaqlıq", measure: /\b(\d{2,5})\s*(?:nits?|cd\/m2)\b/, unit: "nit", integer: true },
  {
    categories: [67, 72], id: "display_features", label: "Ekran imkanları", choices: {
      hdr: ["HDR", feature(/\b(?:hdr(?:10)?|dolby vision)\b/)], curved: ["Əyri ekran", /\b(?:curved|eyri ekran)\b/],
      speakers: ["Daxili dinamiklər", feature(/\b(?:(?:daxili|qurasdirilmis) dinamik\w*|built[- ]in speakers?)\b/)],
      gaming: ["Oyun rejimi", /\b(?:game mode|oyun rejimi|game optimizer)\b/],
    },
  },
  {
    categories: [66], id: "headphone_style", label: "Qulaqlıq forması", choices: {
      inear: ["Qulaqdaxili", /\b(?:qulaqdaxili|vakuum|in[- ]ear)\b/], overear: ["Tam ölçülü", /\b(?:tam olculu|over[- ]ear)\b/],
      onear: ["Qulaqüstü", /\b(?:qulaqustu|on[- ]ear)\b/], bone: ["Sümük keçiricili", /\b(?:sumuk kecirici\w*|bone conduction)\b/],
    },
  },
  {
    categories: [66], id: "audio_features", label: "Səs imkanları", choices: {
      anc: ["Aktiv səsboğma", feature(/\b(?:anc|aktiv ses[- ]?kuy\w* bogul\w*|active noise cancelling)\b/)],
      mic: ["Mikrofon", feature(/\bmikrofon(?:lu)?\b/)], stereo: ["Stereo", feature(/\bstereo\b/)],
    },
  },
  {
    categories: [66], id: "audio_use", label: "Təyinat", choices: {
      gaming: ["Oyun", /\b(?:gaming|geymer|oyun ucun)\b/], studio: ["Studiya", /\b(?:studiya|studio)\b/],
      sport: ["İdman", /\b(?:idman ucun|sport)\b/], kids: ["Uşaq", /\busaqlar ucun\b/],
    },
  },
  { categories: [66, 76], id: "runtime", label: "İşləmə müddəti", measure: /\b(\d{1,3}(?:[.,]\d)?)\s*saat(?:liq)?\b(?!\s*(?:zemanet|catdirilma))/, unit: "saat" },
  { categories: [66, 72], id: "audio_power", label: "Səs gücü", measure: /\b(\d{1,4}(?:[.,]\d)?)\s*(?:w|vt|watt)\b/, unit: "Vt" },
  {
    categories: [70, 72, 75, 76], id: "wireless", label: "Simsiz bağlantı", choices: {
      bluetooth: ["Bluetooth", feature(/\bbluetooth\b/)], wifi: ["Wi-Fi", feature(/\bwi[- ]?fi\b/)],
      dlna: ["DLNA", feature(/\bdlna\b/)], miracast: ["Miracast", feature(/\bmiracast\b/)],
    },
  },
  { categories: [72], id: "hdmi_count", label: "HDMI portları", measure: /\b([1-9])\s*[x×]?\s*hdmi\b/, integer: true },
  {
    categories: [72], id: "tv_os", label: "TV sistemi", choices: {
      home: ["HomeOS", /\bhome ?os\b/], myhome: ["MyHomeScreen", /\bmy ?home ?screen\b/],
      android: ["Android TV", /\bandroid tv\b/], google: ["Google TV", /\bgoogle tv\b/], webos: ["webOS", /\bweb ?os\b/], tizen: ["Tizen", /\btizen\b/],
    },
  },
  {
    categories: [75], id: "sensor_format", label: "Sensor formatı", choices: {
      full: ["Full Frame", /\b(?:full[- ]?frame|tam kadr)\b/], aps: ["APS-C", /\baps[- ]?c\b/], mft: ["Micro 4/3", /\b(?:micro 4\/3|mft|micro four thirds)\b/],
    },
  },
  {
    categories: [75], id: "stabilizer", label: "Stabilizasiya", choices: {
      optical: ["Optik", feature(/\b(?:ois|optik stabilizasiya)\b/)], electronic: ["Elektron", feature(/\b(?:eis|elektron stabilizasiya)\b/)],
      ibis: ["Korpusda", feature(/\bibis\b/)],
    },
  },
  {
    categories: [76], id: "watch_case", label: "Korpus materialı", choices: {
      steel: ["Polad", /\b(?:polad|stainless steel)\b/], aluminium: ["Alüminium", /\b(?:aluminium|aluminum)\b/], titanium: ["Titan", /\btitan(?:ium)?\b/],
    },
  },
  {
    categories: [65, 66, 76], id: "protection", label: "Suya davamlılıq", choices: {
      resistant: ["Suya davamlı", feature(/\b(?:suya davamli|ip[x0-6][4-9]|(?:3|5|10|20)\s*atm)\b/)],
    },
  },
  { categories: [68], id: "charging_power", label: "Şarj gücü", measure: /\b(\d{1,3})\s*(?:w|vt|watt)\b/, unit: "Vt", integer: true },
  { categories: [70], id: "frames", label: "Kadr tezliyi", measure: /\b(\d{1,3})\s*fps\b/, unit: "fps", integer: true },
  {
    categories: [70], id: "optical_drive", label: "Disk oxuyucu", choices: {
      disc: ["Diskli", /\b(?:diskli|disc edition|blu[- ]?ray)\b/], digital: ["Disksiz", /\b(?:disksiz|digital edition)\b/],
    },
  },
  {
    categories: [73], id: "network_protocol", label: "Protokol", choices: {
      zigbee: ["Zigbee", /\bzigbee\b/], matter: ["Matter", /\bmatter\b/], thread: ["Thread", /\bthread\b/], zwave: ["Z-Wave", /\bz[- ]wave\b/],
    },
  },
  { categories: [73], id: "lan_ports", label: "LAN portları", measure: /\b(\d{1,2})\s*[x×]?\s*(?:gigabit )?lan\b/, integer: true },
  {
    categories: [74], id: "paper", label: "Kağız formatı", choices: {
      a3: ["A3", /\ba3\b/], a4: ["A4", /\ba4\b/], a5: ["A5", /\ba5\b/],
    },
  },
  { categories: [74], id: "print_speed", label: "Çap sürəti", measure: /\b(\d{1,3})\s*(?:ppm|sehife\s*\/\s*deq)\b/, unit: "səhifə/dəq", integer: true },

  // Legacy categories 9 and 37 have no type selector. Match explicit product
  // names, using the same option identifiers as the form in category 117.
  {
    categories: [9, 37], id: "appliance_type", label: "Texnika növü", primary: true, choices: {
      "3894": ["Soyuducular", /\b(?:soyuducu|dondurucu)\w*\b/],
      "3889": ["Paltaryuyanlar", /\b(?:paltar|camasir) ?yuyan\w*\b/],
      "45547": ["Paltarqurudanlar", /\bpaltar ?qurudan\w*\b/],
      "3893": ["Qabyuyanlar", /\bqab ?yuyan\w*\b/],
      "3895": ["Kondisionerlər", /\bkondisioner\w*\b/],
      "3888": ["Tozsoranlar", /\btozsoran\w*\b/],
      "3891": ["Mikrodalğalı sobalar", /\bmikrodalgali\b/],
      "34629": ["Mini sobalar", /\bmini ?soba\w*\b/],
      "34628": ["Quraşdırılan sobalar", /\b(?:qurasdirilan|ankastre) soba\w*\b/],
      "3892": ["Plitələr", /\bplite\w*\b/],
      "3896": ["Qızdırıcılar", /\bqizdirici\w*\b/],
      "7657": ["Aspiratorlar", /\baspirator\w*\b/],
      "38103": ["Hava nəmləndiriciləri və təmizləyiciləri", /\bhava (?:nemlendirici|temizleyici)\w*\b/],
      "7628": ["Elektrik çaydanlar və termopotlar", /\b(?:elektrik caydan|termopot)\w*\b/],
      "34725": ["Sərinkeşlər", /\b(?:serinkes|ventilyator)\w*\b/],
      "34671": ["Fritürlar", /\b(?:fritur|air ?fryer)\w*\b/],
      "3890": ["Ütülər", /\butu(?:ler|su|nu|si)?\b/],
      "7629": ["Blenderlər, mikserlər, mətbəx kombaynları", /\b(?:blender|mikser|metbex kombayn)\w*\b/],
      "34686": ["Blinçik və vafli aparatı", /\b(?:blincik|vafli) (?:aparat|bisi|hazirla)\w*\b/],
      "7687": ["Elektrik samovarlar", /\belektrik(?:li)? samovar\w*\b/],
      "7632": ["Ətçəkən maşınlar", /\bet ?ceken\w*\b/],
      "7633": ["Qəhvədəmləyənlər və qəhvə maşınları", /\b(?:qehve ?demleyen|qehve masin|kofe ?masin|espresso aparat)\w*\b/],
      "7686": ["Samovarlar", /(?<!elektrik )(?<!elektrikli )\bsamovar\w*\b/],
      "7634": ["Şirəçəkənlər", /\bsire ?ceken\w*\b/],
      "34627": ["Su dispenserləri və kulerləri", /\bsu (?:dispenser|kuler)\w*\b/],
      "34621": ["Su filtrləri və pompaları", /\bsu (?:filtr|pompa)\w*\b/],
      "34727": ["Süd separatorları", /\bsud separator\w*\b/],
      "34669": ["Termometrlər", /\btermometr\w*\b/],
      "34685": ["Tərəzilər", /\bterezi\w*\b/],
      "7631": ["Tikiş maşınları", /\btikis masin\w*\b/],
      "7630": ["Tosterlər və çörəkbişirənlər", /\b(?:toster|corek ?bisiren)\w*\b/],
      "34684": ["Vakuum paketləyicilər", /\bvakuum (?:paketle|qablasdir)\w*\b/],
      "3898": ["Digər", /\bdiger (?:meiset )?texnika\w*\b/],
      "34728": ["Multibişiricilər", /\bmulti ?bisirici\w*\b/],
    },
  },
  { categories: appliances, id: "capacity", label: "Həcm", measure: new RegExp(String.raw`\b${decimal}\s*(?:l|litr(?:lik|dir)?)\b`), unit: "litr" },
  {
    categories: appliances, id: "energy", label: "Enerji sinfi", choices: {
      "a-plus-plus-plus": ["A+++", energyClass("a+++")], "a-plus-plus": ["A++", energyClass("a++")],
      "a-plus": ["A+", energyClass("a+")], a: ["A", energyClass("a")], b: ["B", energyClass("b")],
      c: ["C", energyClass("c")], d: ["D", energyClass("d")], e: ["E", energyClass("e")],
      f: ["F", energyClass("f")], g: ["G", energyClass("g")],
    },
  },
  {
    categories: appliances, id: "cooling", label: "Soyutma sistemi", choices: {
      "no-frost": ["No Frost", feature(/\bno[- ]?frost\b/)], static: ["Statik", /\bstatik soyutma\b/],
      drip: ["Damcılı", /\bdamcili\b/],
    },
  },
  { categories: appliances, id: "height", label: "Hündürlük", measure: new RegExp(String.raw`\bhundurlu(?:k|yu)\s*[:=-]?\s*${decimal}\s*(?:sm|cm)\b`), unit: "sm" },
  { categories: appliances, id: "width", label: "En", measure: new RegExp(String.raw`\beni?\s*[:=-]?\s*${decimal}\s*(?:sm|cm)\b`), unit: "sm" },
  { categories: appliances, id: "laundry", label: "Camaşır tutumu", measure: new RegExp(String.raw`^(?=.*\b(?:paltaryuyan\w*|paltarqurudan\w*|paltar qurudan|camasir\w*|yuklenme\w*)\b).*?\b${decimal}\s*(?:kq|kg)\b`), unit: "kq" },
  {
    categories: appliances, id: "loading", label: "Yükləmə növü", choices: {
      front: ["Öndən", /\b(?:onden yukle\w*|frontal yukle\w*|front load)\b/],
      top: ["Üstdən", /\b(?:ustden yukle\w*|yuxaridan yukle\w*|top load)\b/],
    },
  },
  { categories: appliances, id: "spin", label: "Sıxma sürəti", measure: /\b(\d{3,4})\s*(?:rpm|dovr\s*\/\s*deq)\b/, unit: "dövr/dəq", integer: true },
  { categories: appliances, id: "place_settings", label: "Qab tutumu", measure: /\b(\d{1,2})\s*dest(?:lik)?\b/, unit: "dəst", integer: true },
  { categories: appliances, id: "noise", label: "Səs səviyyəsi", measure: /\b(\d{1,3}(?:[.,]\d)?)\s*db(?:a)?\b/, unit: "dB" },
  { categories: appliances, id: "btu", label: "Soyutma gücü", measure: /\b(\d{4,6})\s*btu\b/, unit: "BTU", integer: true },
  { categories: appliances, id: "room_size", label: "Otaq sahəsi", measure: /\b(\d{1,3})\s*(?:m2|kv\.?\s*m|kvadratmetr)\b/, unit: "m²" },
  { categories: appliances, id: "power", label: "Güc", measure: /\b(\d{1,5})\s*(?:w|vt|watt)\b/, unit: "Vt", integer: true },
  { categories: appliances, id: "suction", label: "Sorma gücü", measure: /\b(\d{2,6})\s*pa\b/, unit: "Pa", integer: true },
  {
    categories: appliances, id: "appliance_features", label: "Funksiyalar", choices: {
      inverter: ["İnverter", feature(/\binverter(?:li)?\b/)], drying: ["Qurutma", feature(/\b(?:qurutma|qurutmali|qurudulma)\b/)],
      heating: ["İsitmə", feature(/\b(?:isitme rejimi|isitme funksiyasi)\b/)], lidar: ["LiDAR", feature(/\blidar\b/)],
      cleaning: ["Özünütəmizləmə", feature(/\bozunu[- ]?temizleme\b/)],
    },
  },

  // Child weight refers to the child, never the weight of the folded buggy.
  { categories: childProducts, id: "child_weight", label: "Uşağın maksimal çəkisi", measure: new RegExp(String.raw`(?:\b(?:maksimal|maksimum|maks\.?|max\.?)\s+(?:yuk|ceki)\w*\s*[:=-]?\s*|\busa[gq]in (?:maksimal )?cekisi\s*[:=-]?\s*|\b\d{1,2}${range})${decimal}\s*(?:kq|kg)\b`), unit: "kq" },
  { categories: [146, 147], id: "child_min_weight", label: "Uşağın minimal çəkisi", measure: new RegExp(String.raw`\b${decimal}${range}\d{1,2}(?:[.,]\d)?\s*(?:kq|kg)\b`), unit: "kq" },
  { categories: [141, 146], id: "min_age", label: "Minimum yaş", measure: new RegExp(String.raw`\b(\d{1,2})(?:${range}\d{1,2}\s*yas\b|\s*yasdan\b)`), unit: "yaş", integer: true },
  { categories: [141, 146], id: "max_age", label: "Maksimum yaş", measure: new RegExp(String.raw`\b(\d{1,2})\s*yas(?:a(?:dek| qeder))?\b`), unit: "yaş", integer: true },
  { categories: [141, 146], id: "min_months", label: "Minimum yaş, ayla", measure: new RegExp(String.raw`\b(\d{1,2})(?:${range}\d{1,2}\s*ay\b|\s*aydan\b)`), unit: "ay", integer: true },
  { categories: [141], id: "stroller_weight", label: "Arabanın çəkisi", measure: new RegExp(String.raw`\b(?:araba(?:nin)?|arabanin oz|kalyaska(?:nin)?) cekisi\s*[:=-]?\s*${decimal}\s*(?:kq|kg)\b`), unit: "kq" },
  {
    categories: [141], id: "stroller_type", label: "Araba növü", primary: true, choices: {
      walking: ["Gəzinti", /\bgezinti araba\w*\b/], twin: ["Əkizlər üçün", /\bekiz(?:ler)?(?: ucun)?\b/],
      modular: ["Modullu", /\b(?:modullu|2[- ]in[- ]1|3[- ]in[- ]1)\b/], cradle: ["Araba-beşik", /\b(?:araba[- ]besik|besikli araba\w*)\b/],
    },
  },
  {
    categories: [141], id: "stroller_features", label: "Arabanın imkanları", choices: {
      folding: ["Qatlanan", /\b(?:qatlanan|qatlana bilen)\b/], reversible: ["Dəyişən tutacaq", /\b(?:deyisdirile bilen|ikiterefli) tutacaq\b/],
      reclining: ["Tənzimlənən arxa hissə", /\b(?:arxa(?:si| hissesi)|soykenec\w*) tenzimlen\w*\b/],
    },
  },
  {
    categories: [146], id: "seat_mount", label: "Bərkitmə", primary: true, choices: {
      isofix: ["ISOFIX", feature(/\biso[- ]?fix\b/)], belt: ["Avtomobil kəməri", /\b(?:avtomobil(?:in)? kemeri|kemerle berkidil\w*)\b/],
      latch: ["LATCH", feature(/\blatch\b/)],
    },
  },
  {
    categories: [146], id: "seat_type", label: "Oturacaq növü", choices: {
      booster: ["Yüksəldici", /\b(?:yukseldici|buster|booster)\b/], carrier: ["Avtobeşik", /\b(?:avtobesik|avtolyulka|avto besik)\b/],
      swivel: ["Fırlanan", /\b(?:firlanan|360[° ]*\s*derece)\b/],
    },
  },
  {
    categories: [146], id: "seat_standard", label: "Təhlükəsizlik standartı", choices: {
      r129: ["R129 / i-Size", /\b(?:r[- ]?129|i[- ]?size)\b/], r44: ["R44", /\br[- ]?44\b/],
    },
  },
  {
    categories: [146], id: "safety_belt", label: "Təhlükəsizlik kəməri", choices: {
      three: ["3 nöqtəli", /\b3[- ]?noqteli\b/], five: ["5 nöqtəli", /\b5[- ]?noqteli\b/],
    },
  },
  { categories: [147], id: "pack_count", label: "Paketdə say", measure: /\b(\d{1,3})\s*(?:eded(?:lik)?|pcs)\b/, unit: "ədəd", integer: true },
  { categories: [147], id: "diaper_size", label: "Bez ölçüsü", measure: /\b(?:bez(?:ler)?i?|olcu(?:su)?|size|nomre)\s*(?:[:-]|[nN]o\.?)?\s*([0-8])\b(?!\s*(?:kq|kg|eded|pcs|[-–—]))/, integer: true },
  {
    categories: [147], id: "hygiene_features", label: "Xüsusiyyətlər", choices: {
      indicator: ["Nəmlik göstəricisi", feature(/\b(?:nemlik|doldurma|dolma) (?:gosterici\w*|indikator\w*)\b/)],
      folding: ["Qatlanan", /\b(?:qatlanan|qatlana bilen)\b/], thermometer: ["Termometrli", feature(/\btermometr(?:li)?\b/)],
      removable: ["Çıxarılan içlik", /\bcixarilan (?:ic hisse\w*|iclik)\b/],
    },
  },
];
