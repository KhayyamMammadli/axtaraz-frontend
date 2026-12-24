import type { DiscoveryField } from "./discovery-filters";

// Text is normalized by matchesDiscovery. Require evidence of the attribute,
// including a unit for numerical values; model numbers alone are ambiguous.
export const marketGoods: DiscoveryField[] = [
  {
    categories: [111, 114, 124, 125, 138, 149, 152], id: "fabric", label: "Parça və material", choices: {
      cotton: ["Pambıq", /\b(?:pambiq(?:li|dan)?|cotton)\b/],
      wool: ["Yun", /\b(?:yun(?:lu|dan)?|wool)\b/],
      silk: ["İpək", /\b(?:ipek(?:den)?|silk)\b/],
      linen: ["Kətan", /\b(?:ketan(?:dan)?|linen)\b/],
      leather: ["Təbii dəri", /\b(?:tebii|natural|heqiqi) deri(?:den)?\b/],
      faux: ["Süni dəri", /\b(?:(?:suni|eko|ekoloji)[ -]?deri|dermatin)\b/],
      suede: ["Zamşa", /\b(?:zamsa|suede)\b/], velvet: ["Məxmər", /\b(?:mexmer|velvet)\b/],
      polyester: ["Poliester", /\bpol[yi]ester\b/],
    },
  },
  {
    categories: [111, 113, 114, 118, 130, 138, 141, 142, 143, 145, 146, 149, 150], id: "goods_color", label: "Rəng", choices: {
      black: ["Qara", /\b(?:qara|black)\b/], white: ["Ağ", /\b(?:ag|white)\b/],
      grey: ["Boz", /\b(?:boz|gr[ea]y)\b/], beige: ["Bej", /\b(?:bej|beige)\b/],
      brown: ["Qəhvəyi", /\b(?:qehveyi|brown)\b/], blue: ["Mavi", /\b(?:mavi|goy|blue)\b/],
      red: ["Qırmızı", /\b(?:qirmizi|red)\b/], green: ["Yaşıl", /\b(?:yasil|green)\b/],
      pink: ["Çəhrayı", /\b(?:cehrayi|pink)\b/], yellow: ["Sarı", /\b(?:sari|yellow)\b/],
    },
  },
  { categories: [112, 127, 148], id: "volume_ml", label: "Həcm", measure: /\b(\d{1,5}(?:[.,]\d+)?)\s*(?:ml|millilitr)\b/, unit: "ml" },
  {
    categories: [112], id: "fragrance", label: "Ətir qrupu", choices: {
      floral: ["Çiçək", /\b(?:cicek|gul) (?:etirli|notlari|qoxulu)|\bfloral\b/],
      citrus: ["Sitrus", /\b(?:sitrus|citrus)\b/], wood: ["Odunsu", /\b(?:odunsu|agacsi|woody)\b/],
      oriental: ["Şərq", /\b(?:serq etri|oriental)\b/],
    },
  },
  {
    categories: [113], id: "watch_movement", label: "Saat mexanizmi", choices: {
      quartz: ["Kvars", /\b(?:kvars|quartz)\b/], automatic: ["Avtomatik", /\b(?:avtomatik|automatic|avtopodzavod)\b/],
      hand: ["Əllə qurulan", /\b(?:elle qurulan|el ile qurulan|manual winding)\b/],
    },
  },
  {
    categories: [118, 121, 137, 140, 143, 144, 151], id: "base_material", label: "Əsas material", choices: {
      wood: ["Taxta", /\b(?:taxta(?:dan)?|massiv agac|tebii agac|wood)\b/],
      metal: ["Metal", /\b(?:metal(?:dan)?|demir(?:den)?|polad(?:dan)?)\b/],
      plastic: ["Plastik", /\b(?:plastik(?:den)?|plastmas)\b/], mdf: ["MDF", /\bmdf\b/],
      laminate: ["Laminat", /\b(?:laminat|ldsp|ldsp-den)\b/],
    },
  },
  {
    categories: [119, 122, 123], id: "tool_source", label: "Enerji mənbəyi", choices: {
      mains: ["Şəbəkə", /\b(?:sebekeden|simli|kabelli|220\s*v(?:olt)?)\b/],
      battery: ["Akkumulyator", /\b(?:akk?umulyatorlu|sarjli|akulu|batareyali)\b/],
      solar: ["Günəş", /\bgunes (?:enerjisi|paneli|batareyasi)\w*\b/],
    },
  },
  {
    categories: [120, 126, 148], id: "vessel", label: "Qabın materialı", choices: {
      glass: ["Şüşə", /\bsuse(?:den)?\b/], ceramic: ["Keramika", /\bkeramik(?:a|adan)?\b/],
      plastic: ["Plastik", /\bplastik(?:den)?\b/], steel: ["Paslanmayan polad", /\b(?:paslanmayan polad|paslanmaz polad|stainless steel)\b/],
    },
  },
  {
    categories: [125], id: "weave", label: "Toxunuş", choices: {
      hand: ["Əl işi", /\b(?:el isi|el toxumasi|elde toxun\w*)\b/],
      machine: ["Maşın toxuması", /\b(?:masin toxumasi|masinla toxun\w*|fabrik xalca\w*)\b/],
    },
  },
  {
    categories: [127], id: "detergent", label: "Yuyucu vasitənin forması", choices: {
      powder: ["Toz", /\b(?:yuyucu toz|yuma tozu|toz halinda)\w*\b/],
      gel: ["Gel", /\b(?:gel|gel seklinde)\b/], capsule: ["Kapsul", /\bkapsul\w*\b/],
    },
  },
  {
    categories: [128], id: "coffee", label: "Qəhvə forması", choices: {
      bean: ["Dənə", /\b(?:dene(?:li)?|toxum) (?:qehve|kofe)\b/],
      ground: ["Üyüdülmüş", /\buyudulmus (?:qehve|kofe)\b/],
      instant: ["Həll olan", /\b(?:hell olan|instant) (?:qehve|kofe|coffee)\b/],
    },
  },
  { categories: [129, 130], id: "wheel_inch", label: "Təkər diametri", measure: /\b(\d{1,2}(?:[.,]\d+)?)\s*(?:duym|inch|inc|”|")(?=\s|[.,!]|$)/, unit: "düym" },
  {
    categories: [130], id: "bike_brake", label: "Əyləc", choices: {
      hydraulic: ["Hidravlik", /\bhidravlik (?:disk )?(?:eylec|tormoz)\w*/],
      mechanical: ["Mexaniki", /\bmexaniki (?:disk )?(?:eylec|tormoz)\w*/], v: ["V-brake", /\bv[ -]?brake\b/],
    },
  },
  {
    categories: [132], id: "sound", label: "Səslənmə", choices: {
      acoustic: ["Akustik", /\bakustik\b/], electric: ["Elektrik", /\b(?:elektro ?gitara|elektrik gitara|electric guitar)\b/],
      digital: ["Rəqəmsal", /\b(?:reqemsal|digital|elektron)\b/],
    },
  },
  {
    categories: [133, 139], id: "book_language", label: "Nəşrin dili", choices: {
      az: ["Azərbaycan", /\b(?:azerbaycanca|azerbaycan dili(?:nde)?)\b/],
      ru: ["Rus", /\b(?:rusca|rus dili(?:nde)?)\b/],
      en: ["İngilis", /\b(?:ingilisce|ingilis dili(?:nde)?|in english)\b/],
      tr: ["Türk", /\b(?:turkce|turk dili(?:nde)?)\b/],
    },
  },
  {
    categories: [133], id: "binding", label: "Cild", choices: {
      hard: ["Sərt", /\b(?:sert|qalin) (?:cild|uz)\w*|\bhardcover\b/],
      soft: ["Yumşaq", /\b(?:yumsaq|nazik) (?:cild|uz)\w*|\bpaperback\b/],
    },
  },
  { categories: [133], id: "page_count", label: "Səhifə sayı", measure: /\b(\d{1,5})\s*(?:sehife(?:lik)?|pages)\b/, integer: true },
  { categories: [134], id: "tent_size", label: "Çadır tutumu", measure: /\b(\d{1,2})\s*neferlik\s+cadir\b/, unit: "nəfər", integer: true },
  {
    categories: [136], id: "ticket_format", label: "Biletin formatı", choices: {
      digital: ["Elektron", /\b(?:elektron bilet|e-bilet|e-ticket|pdf bilet)\w*/],
      paper: ["Kağız", /\b(?:kagiz|cap olunmus|fiziki) bilet\w*/],
    },
  },
  {
    categories: [146], id: "seat_direction", label: "Oturacağın istiqaməti", choices: {
      forward: ["İrəli", /\b(?:ireli baxan|uzu ireli|forward[ -]facing)\b/],
      rear: ["Arxaya", /\b(?:arxaya baxan|uzu arxaya|rear[ -]facing)\b/],
    },
  },
  {
    categories: [22, 50, 154, 155, 158, 159, 160, 161, 162, 163, 164], id: "animal_sex", label: "Cinsiyyət", choices: {
      male: ["Erkək", /\b(?:erkek|erkekdir|male)\b/], female: ["Dişi", /\b(?:disi|disidir|female)\b/],
    },
  },
  {
    categories: [156], id: "feed_form", label: "Yem forması", choices: {
      dry: ["Quru", /\bquru (?:it |pisik )?(?:yem|qida)\w*/], wet: ["Yaş", /\b(?:yas|nem) (?:it |pisik )?(?:yem|qida)\w*/],
    },
  },
  { categories: [157], id: "aquarium_litres", label: "Akvariumun həcmi", measure: /\b(\d{1,5})\s*(?:l|litr(?:lik)?)\b(?!\s*\/)/, unit: "litr", integer: true },
  {
    categories: [113], id: "strap", label: "Saatın bağlanması", choices: {
      bracelet: ["Qolbaq", /\b(?:qolbaqli saat|metal qolbaq|polad qolbaq|berkitme novu:?\s*qolbaq)\b/],
      band: ["Kəmər", /\b(?:deri|silikon|kaucuk|parca) kemer\w*/],
    },
  },
  { categories: [113], id: "dial_mm", label: "Korpus diametri", measure: /\b(?:korpus(?:un)?|siferblat(?:in)?) diametri:?\s*(\d{1,2}(?:[.,]\d)?)\s*mm\b/, unit: "mm" },
  {
    categories: [118, 124, 140, 144, 152], id: "bed_capacity", label: "Yataq ölçüsü", choices: {
      single: ["Birnəfərlik", /\b(?:bir|1)[ -]?neferlik\b/],
      double: ["İkinəfərlik", /\b(?:iki|2)[ -]?neferlik\b/],
    },
  },
  {
    categories: [125], id: "rug_dimensions", label: "Xalçanın ölçüsü", choices: {
      small: ["1 × 2 m", /\b(?:1\s*m?\s*[x×*]\s*2\s*m|100\s*[x×*]\s*200\s*(?:sm|cm))\b/],
      medium: ["1,5 × 2 m", /\b(?:1[.,]50?\s*m?\s*[x×*]\s*2\s*m|150\s*[x×*]\s*200\s*(?:sm|cm))\b/],
      large: ["2 × 3 m", /\b(?:2\s*m?\s*[x×*]\s*3\s*m|200\s*[x×*]\s*300\s*(?:sm|cm))\b/],
      xl: ["3 × 4 m", /\b(?:3\s*m?\s*[x×*]\s*4\s*m|300\s*[x×*]\s*400\s*(?:sm|cm))\b/],
    },
  },
  {
    categories: [130], id: "frame_material", label: "Çərçivə materialı", choices: {
      aluminum: ["Alüminium", /\b(?:alumini?um|alumin[yi]um|aluminum)\b/],
      carbon: ["Karbon", /\b(?:karbon|carbon)\b/], steel: ["Polad", /\b(?:polad|steel)\b/],
    },
  },
  { categories: [130], id: "bike_gears", label: "Sürət sayı", measure: /\b(?:suret(?:lerin)? sayi:?\s*|(?=\d{1,2}\s*(?:suret(?:li)?|speed)\b))(\d{1,2})\b/, integer: true },
  {
    categories: [131], id: "coin_material", label: "Sikkənin materialı", choices: {
      silver: ["Gümüş", /\bgumus(?:den)?\b(?! reng)/], gold: ["Qızıl", /\bqizil(?:dan)?\b(?! reng)/],
      bronze: ["Bürünc", /\b(?:burunc|bronza)\b/], copper: ["Mis", /\bmis(?:den)?\b/],
    },
  },
  {
    categories: [138], id: "child_height", label: "Boy (sm)", choices: {
      infant: ["56–80", /\b(?:5[6-9]|[67]\d|80)\s*(?:sm|cm)\b/],
      toddler: ["86–104", /\b(?:8[6-9]|9\d|10[0-4])\s*(?:sm|cm)\b/],
      junior: ["110–128", /\b(?:11\d|12[0-8])\s*(?:sm|cm)\b/],
      teen: ["134–164", /\b(?:13[4-9]|1[45]\d|16[0-4])\s*(?:sm|cm)\b/],
    },
  },
  { categories: [141, 145], id: "wheel_count", label: "Təkər sayı", measure: /\b([3-8])\s*teker(?:li)?\b/, integer: true },
  {
    categories: [140, 144], id: "drawers", label: "Siyirmə", choices: {
      with: ["Siyirməli", /\b(?:siyirmeli|cekmeceli|siyirmesi var)\b/],
      without: ["Siyirməsiz", /\b(?:siyirmesiz|cekmecesiz|siyirmesi yoxdur)\b/],
    },
  },
  {
    categories: [155, 158, 160], id: "pet_vaccine", label: "Peyvənd", choices: {
      yes: ["Peyvəndli", /\b(?:peyv(?:end|endleri) vurulub|peyvendlidir|peyvendli|peyvendi var)\b(?! deyil)/],
      no: ["Peyvəndsiz", /\b(?:peyvendsiz|peyvendi yoxdur|peyvend vurulmayib|peyvendli deyil)\b/],
    },
  },
  {
    categories: [157], id: "tank_shape", label: "Akvariumun forması", choices: {
      rectangle: ["Dördbucaq", /\b(?:dordbucaq(?:li)?|duzbucaq(?:li)?)\b/],
      round: ["Dairəvi", /\b(?:yumru|dairevi|kurevi)\b/], corner: ["Künc", /\bkunc(?:luk)? akvarium\w*/],
    },
  },
];
