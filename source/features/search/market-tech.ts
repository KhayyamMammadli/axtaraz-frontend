import type { DiscoveryField } from "./discovery-filters";

// Require an explicit specification. Brand names alone never imply compatibility.
function stated(expression: RegExp) {
  return new RegExp(String.raw`\b(?:` + expression.source + String.raw`)\b(?!\s+(?:(?:desteyi|funksiyasi) )?(?:yoxdur|yox|deyil|islemir|desteklenmir|desteklemir|movcud deyil)\b)`);
}

export const marketTech: DiscoveryField[] = [
  {
    categories: [68], id: "keyboard_mechanism", label: "Klaviatura mexanizmi", choices: {
      mechanical: ["Mexaniki", stated(/mexaniki (?:oyun )?klaviatura\w*|mechanical keyboard/)],
      membrane: ["Membran", stated(/membran(?:li)? (?:oyun )?(?:klaviatura\w*|qurulus\w*)|membrane keyboard/)],
    },
  },
  {
    categories: [68], id: "mouse_dpi", label: "Siçanın maksimal həssaslığı", integer: true, unit: "DPI",
    measure: /^(?=.*\b(?:sican\w*|mouse)\b).*?\b(\d{3,6})\s*dpi\b/,
  },
  {
    categories: [71], id: "number_payment", label: "Nömrənin ödəniş üsulu", choices: {
      credit: ["Kreditlə", stated(/kreditle (?:satis\w*|verilir|satilir|almaq)|kredit (?:var|mumkundur)/)],
      cash: ["Nağd", stated(/nagd (?:odenis\w*|satis\w*|alis\w*|satilir|qiymet\w*)/)],
    },
  },
  {
    categories: [74], id: "printer_functions", label: "Printerin imkanları", choices: {
      scan: ["Skan", stated(/skan(?:er|lama| etmek)?|scan/)],
      copy: ["Surətçıxarma", stated(/suret ?cixarma\w*|copy|kserokopiya\w*/)],
      fax: ["Faks", stated(/faks|fax/)],
      wireless: ["Simsiz çap", stated(/simsiz cap\w*|wi[- ]?fi (?:vasitesile )?cap\w*|wireless printing/)],
    },
  },
  {
    categories: [77], id: "desktop_form", label: "Kompüterin növü", choices: {
      tower: ["Sistem bloku", stated(/sistem blok(?:u|lari)?/)],
      aio: ["Monoblok", stated(/monoblok\w*|all[- ]in[- ]one|aio/)],
      mini: ["Mini kompüter", stated(/mini[- ]?(?:pc|komp(?:y)?uter\w*)/)],
    },
  },
  {
    categories: [5, 33, 65, 78], id: "sim_format", label: "SIM formatı", choices: {
      mini: ["Mini-SIM", stated(/mini[- ]?sim/)], micro: ["Micro-SIM", stated(/micro[- ]?sim/)],
      nano: ["Nano-SIM", stated(/nano[- ]?sim/)],
    },
  },
  {
    categories: [66], id: "bluetooth_version", label: "Bluetooth versiyası",
    choices: Object.fromEntries(["4.0", "4.1", "4.2", "5.0", "5.1", "5.2", "5.3", "5.4", "6.0"].map((version): [string, [string, RegExp]] => [
      version.replace(".", "-"), [version, stated(new RegExp("(?:bluetooth|bt) *v?" + version.replace(".", "[.,]")))],
    ])),
  },
  {
    categories: [66], id: "voice_assistant", label: "Səsli köməkçi", choices: {
      alexa: ["Alexa", stated(/alexa/)], alice: ["Alisa", stated(/(?:yandex )?alisa/)],
      siri: ["Siri", stated(/siri/)], google: ["Google Assistant", stated(/google assistant/)],
    },
  },
  {
    categories: [70], id: "console_format", label: "Konsolun növü", choices: {
      portable: ["Portativ", stated(/(?:portativ|dasina bilen|handheld) (?:oyun )?(?:konsol\w*|console)/)],
      hybrid: ["Hibrid", stated(/hibrid (?:oyun )?konsol\w*/)],
      home: ["Stasionar", stated(/stasionar (?:oyun )?konsol\w*/)],
    },
  },
  {
    categories: [73], id: "wifi_band", label: "Wi-Fi tezliyi", choices: {
      low: ["2,4 GHz", stated(/(?<!cpu )2[.,]4\s*(?:ghz|qhs)/)],
      high: ["5 GHz", stated(/(?<!\d[.,])5\s*(?:ghz|qhs)/)],
      six: ["6 GHz", stated(/(?<!\d[.,])6\s*(?:ghz|qhs)/)],
    },
  },
  {
    categories: [75], id: "lens_mount", label: "Obyektiv yuvası", choices: {
      ef: ["Canon EF", stated(/canon ef(?![- ]s\b)/)], efs: ["Canon EF-S", stated(/canon ef[- ]s/)],
      rf: ["Canon RF", stated(/canon rf(?![- ]s\b)/)],
      f: ["Nikon F", stated(/nikon f(?! [0-9])/)], z: ["Nikon Z", stated(/nikon z(?! [0-9])/)],
    },
  },
  {
    categories: [75], id: "viewfinder", label: "Vizör", choices: {
      digital: ["Elektron", stated(/evf|elektron (?:vizor|nisanlayici)/)],
      optical: ["Optik", stated(/ovf|optik (?:vizor|nisanlayici)/)],
    },
  },
  {
    categories: [75], id: "memory_card", label: "Yaddaş kartı", choices: {
      sd: ["SD", stated(/(?<!micro[- ])sd/)], micro: ["microSD", stated(/micro[- ]?sd/)],
      sdhc: ["SDHC", stated(/sdhc/)], sdxc: ["SDXC", stated(/sdxc/)], cf: ["CFexpress Type B", stated(/cfexpress type b/)],
    },
  },
  {
    categories: [76], id: "watch_compatibility", label: "Telefonla uyğunluq", choices: {
      android: ["Android", stated(/android (?:ile )?(?:uygun\w*|isleyir|desteyi)/)],
      ios: ["iOS", stated(/(?:ios|iphone) (?:ile )?(?:uygun\w*|isleyir|desteyi)/)],
    },
  },
  {
    categories: [86], id: "camera_storage", label: "Görüntünün saxlanması", choices: {
      cloud: ["Bulud", stated(/bulud (?:yaddas\w*|saxlanc\w*)|cloud storage/)],
      dvr: ["DVR", stated(/dvr/)], ftp: ["FTP", stated(/ftp/)], hdd: ["HDD", stated(/hdd/)], micro: ["microSD", stated(/micro[- ]?sd/)],
    },
  },
  {
    categories: [9, 37, 117], id: "fridge_layout", label: "Soyuducunun quruluşu", choices: {
      single: ["Birkameralı", stated(/bir ?kamerali soyuducu\w*/)],
      mini: ["Mini soyuducu", stated(/mini ?soyuducu\w*/)],
      side: ["Side-by-Side", stated(/side[- ]by[- ]side/)], french: ["French Door", stated(/french door/)],
    },
  },
  {
    categories: [9, 37, 117], id: "dishwasher_size", label: "Qabyuyanın ölçüsü", choices: {
      compact: ["Kompakt", stated(/kompakt qab ?yuyan\w*/)],
      full: ["Tam ölçülü", stated(/tam olculu qab ?yuyan\w*/)],
    },
  },
];
