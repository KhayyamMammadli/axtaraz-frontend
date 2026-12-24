import { fictionPattern } from "./product-concepts";
import type { DiscoveryField } from "./discovery-filters";

// Refinements within real categories. Match the named part, job or product,
// not a generic word shared by unrelated items (disk, şüşə, tutacaq, etc.).
export const discoveryDetails: DiscoveryField[] = [
  {
    categories: [56], id: "system", label: "Avtomobil sistemi", choices: {
      brakes: ["Əyləc sistemi", /\b(?:eylec(?:ler|i|in)?|tormoz\w*|support kaliperi|abs bloku|balata\w*)\b/],
      engine: ["Mühərrik", /\b(?:muherrik(?:i|ler|in)?|motor(?:u|lar)?|porsen\w*|turbo(?:kompressor)?|silindr basligi|qrm|dirsekli val)\b(?! (?:yagi|soyutma|radiator|filtr))/],
      lighting: ["İşıqlandırma", /\b(?:fara(?:lar|si|lari)?|isiqlandirma sistem\w*|dumaneleyhine fara|arxa fener\w*|stop isi[gq]\w*|xenon lampa\w*)\b/],
      body: ["Kuzov", /\b(?:kuzov\w*|bamper\w*|bufer\w*|kapot\w*|bagaj qapagi|yan guzgu\w*|qanad(?:i|lar)?)\b/],
      suspension: ["Asqı", /\b(?:asqi sistem\w*|asqi|amortizator\w*|xodovoy|podveska|stabilizator (?:rezini|linki)|sarnir\w*)\b/],
      transmission: ["Transmissiya", /\b(?:transmissiya\w*|suret(?:ler)? qutu\w*|karobka\w*|ilisme muftasi|differensial\w*|kardan\w*)\b/],
      cooling: ["Soyutma", /\b(?:soyutma sistem\w*|radiator\w*|termostat\w*|su pompasi|soyuducu ventilyator)\b/],
      electrical: ["Elektrik sistemi", /\b(?:elektrik sistem\w*|starter\w*|generator\w*|alisdirma bobini|akkumulyator\w*)\b/],
    },
  },
  {
    categories: [56], id: "engine_part", label: "Mühərrik detalı", choices: {
      piston: ["Porşen", /\bporsen(?:ler|i|leri)?\b/], mount: ["Mühərrik dayağı", /\b(?:motor|muherrik) (?:daya[gq]|yasti[gq])\w*\b/],
      timing: ["Zəncir və kəmər", /\b(?:qrm|(?:motor|muherrik|paylayici) (?:zencir|kemer)\w*)\b/],
      valve: ["Klapan", /\bklapan(?:lar|i|lari)?\b/], turbo: ["Turbo", /\b(?:turbo(?:kompressor)?|turbin\w*)\b/],
      crank: ["Dirsəkli val", /\b(?:dirsekli val|kolenval)\w*\b/], head: ["Silindr başlığı", /\bsilindr basli[gq]\w*\b/],
    },
  },
  {
    categories: [82], id: "commercial_type", label: "Obyektin təyinatı", choices: {
      warehouse: ["Anbar", /\banbar(?:i|lar|lari|dir)?\b/], workshop: ["Emalatxana", /\bemalatxana\w*\b/],
      dining: ["Restoran və kafe", /\b(?:restoran|kafe)(?:lar|ler|si|i|dir)?\b/], hotel: ["Otel və hostel", /\b(?:otel|hotel|hostel)(?:ler|i|dir)?\b/],
      building: ["Bütöv bina", /\b(?:butov bina|bina tam sekilde|butun bina)\b/],
      industrial: ["Sex və istehsalat sahəsi", /\b(?:istehsalat|istehsal (?:sahesi|sexi)|zavod|fabrik|sex(?:i|ler)?)\b/],
    },
  },
  {
    categories: [2, 30], id: "phone_accessory", label: "Telefon aksesuarı", choices: {
      case: ["Telefon qabı", /\b(?:kabro\w*|telefon (?:qabi|uzu)|magsafe qabi|telefon ucun cexol)\b/],
      glass: ["Qoruyucu şüşə", /\b(?:qoruyucu suse|ekran qoruyucu\w*)\b/], powerbank: ["Powerbank", /\bpower ?bank\w*\b/],
      charger: ["Şarj cihazı", /\b(?:sarj cihazi|sarj adapteri|telefon adapteri|magsafe sarj)\b/],
      mount: ["Tutacaq və tripod", /\b(?:telefon (?:tutacagi|ucun tripod|tripodu)|mobil tripod)\b/],
      stabilizer: ["Stabilizator", /\b(?:telefon|smartfon|mobil) (?:ucun )?(?:stabilizator|gimbal)\w*\b/],
      stylus: ["Stilus", /\b(?:stilus|stylus|s pen|apple pencil)\b/],
    },
  },
  {
    categories: [2, 30], id: "phone_part", label: "Telefon detalı", choices: {
      screen: ["Ekran", /\b(?:iphone|samsung|xiaomi|redmi|telefon)\b[^.,;]{0,35}\b(?:ekrani|displeyi)\b(?! (?:qoruyucu|qiriq|cat|deyis|ideal|isle|\d))/],
      board: ["Ana plata", /\b(?:iphone|samsung|xiaomi|redmi|telefon)\b[^.,;]{0,35}\bana platasi\b/],
      battery: ["Akkumulyator", /\b(?:iphone|samsung|xiaomi|redmi|telefon)\b[^.,;]{0,35}\b(?:akkumulyatoru|batareyasi)\b(?! (?:yaxsi|zeif|deyis|\d))/],
    },
  },
  {
    categories: [74], id: "office_device", label: "Xüsusi ofis texnikası", choices: {
      shredder: ["Kağız doğrayan", /\b(?:sreder\w*|shredder\w*|kagiz dograyan)\b/],
      laminator: ["Laminator", /\b(?:laminator\w*|laminasiya aparati)\b/],
    },
  },
  {
    categories: [165, 166], id: "role", label: "Vəzifə", choices: {
      cook: ["Aşpaz", /\b(?:aspaz|kababci)(?:lar|lari|liq)?\b(?! komekcisi)/], assistant: ["Aşpaz köməkçisi", /\baspaz komekcisi\b/],
      waiter: ["Ofisiant", /\b(?:ofisiant|ofisiantka)\w*\b/], barista: ["Barista", /\bbarista\w*\b/],
      administrator: ["Administrator", /\badministrator(?:lar|u)?\b/], cashier: ["Kassir", /\bkassir\w*\b/],
      seller: ["Satıcı", /\bsatici(?:lar|liq)?\b/], accountant: ["Mühasib", /\bmuhasib(?:ler|e)?\b/],
      taxi: ["Taksi sürücüsü", /\btaksi surucu\w*\b/], truck: ["Yük maşını sürücüsü", /\byuk (?:masini|avtomobili) surucu\w*\b/],
      driver: ["Şəxsi sürücü", /\bsexsi surucu\w*\b/], courier: ["Piyada kuryer", /\bpiyada kuryer\w*\b/],
      motorcycle: ["Moto-kuryer", /\bmoto[- ]?kuryer\w*\b/], delivery: ["Sürücü-kuryer", /\b(?:surucu[- ]kuryer|avto[- ]?kuryer)\w*\b/],
    },
  },
  {
    categories: [132], id: "instrument", label: "Milli musiqi aləti", choices: {
      tar: ["Tar", /\btar\b/], saz: ["Saz", /\bsaz\b(?! (?:veziyyet|halda|isleyir))/], kamancha: ["Kamança", /\bkamanca\b/],
      drum: ["Nağara", /\bnagara\b/], zurna: ["Zurna", /\bzurna\b/], flute: ["Tütək", /\btutek\b/],
      gaval: ["Qaval", /\bqaval\b/], balaban: ["Balaban", /\bbalaban\b/], oud: ["Ud", /\bud\b/],
    },
  },
  {
    categories: [133], id: "literature", label: "Kitab növü", choices: {
      fiction: ["Bədii ədəbiyyat", fictionPattern],
      children: ["Uşaq ədəbiyyatı", /\b(?:usaq kitab\w*|nagil(?:lar|lari)?|usaq edebiyyati)\b/],
      tests: ["Test toplusu", /\btest (?:toplusu|kitabi|banki)\b/], textbook: ["Dərslik", /\b(?:derslik\w*|dersliyi|tedris vesaiti)\b/],
      encyclopedia: ["Ensiklopediya", /\bensiklopediya\w*\b/], dictionary: ["Lüğət", /\bluget(?:ler|i)?\b/],
      comics: ["Komiks və manqa", /\b(?:komiks|manqa|manga)(?:lar|si|lari)?\b/], atlas: ["Atlas", /\batlas\b/],
    },
  },
  {
    categories: [139], id: "subject", label: "Fənn", choices: {
      math: ["Riyaziyyat", /\b(?:riyaziyyat|cebr|hendese)\b/], physics: ["Fizika", /\bfizika\b/],
      chemistry: ["Kimya", /\bkimya\b/], biology: ["Biologiya", /\bbiologiya\b/], history: ["Tarix", /\btarix(?:i)?\b/],
      geography: ["Coğrafiya", /\bcografiya\b/], ict: ["İnformatika", /\binformatika\b/],
      az: ["Azərbaycan dili", /\bazerbaycan dili\b/], english: ["İngilis dili", /\b(?:ingilis dili|english)\b/],
      russian: ["Rus dili", /\brus dili\b/], literature: ["Ədəbiyyat", /\bedebiyyat\b/],
    },
  },
  { categories: [139], id: "grade", label: "Sinif", measure: /\b(1[01]|[1-9])(?:[- ]?(?:ci|cu))?\s+sinif\b/, integer: true },
  {
    categories: [157], id: "aquarium", label: "Akvarium avadanlığı", choices: {
      filter: ["Filtr", /\bfiltr(?:i|ler|leri)?\b/], compressor: ["Kompressor", /\bkompressor\w*\b/],
      lighting: ["İşıqlandırma", /\b(?:isiq(?:landirma)?|akvarium lampasi)\b/], pump: ["Nasos", /\bnasos\w*\b/],
      heater: ["Qızdırıcı", /\bqizdirici\w*\b/], decoration: ["Dekor", /\bdekor\w*\b/], siphon: ["Sifon", /\bsifon\w*\b/],
    },
  },
  {
    categories: [159], id: "farm", label: "Heyvan növü", choices: {
      cattle: ["Mal-qara", /\b(?:mal[- ]qara|inek|dana|buzov|duye|okuz|camis)(?:lar|ler|i|si)?\b/],
      sheep: ["Qoyun və quzu", /\b(?:qoyun|quzu|qoc)(?:lar|lari|su)?\b/], goat: ["Keçi", /\b(?:keci|cepis)(?:ler|leri|si|sidir)?\b/],
      chicken: ["Toyuq və cücə", /\b(?:toyuq|cuce|xoruz)(?:lar|ler|leri|lari)?\b/],
      duck: ["Ördək", /\bordek(?:ler|leri)?\b/], turkey: ["Hinduşka", /\bhinduska\w*\b/],
      bees: ["Arı ailəsi", /\b(?:ari ailesi|ari aileleri|bal arisi)\b/],
    },
  },
  {
    categories: [85], id: "equipment_detail", label: "Avadanlığın təyinatı", choices: {
      doner: ["Dönər aparatı", /\bdoner (?:aparati|avadanligi|peci)\b/], mixer: ["Xəmiryoğuran", /\bxemir ?yoguran\w*\b/],
      oven: ["Peşəkar soba", /\b(?:pesekar|professional|restoran|corek) soba\w*\b/], grill: ["Qril", /\bqril\w*\b/],
      ice: ["Buz aparatı", /\bbuz (?:aparati|hazirlayan)\b/], milling: ["Frez dəzgahı", /\bfrez(?:er)? (?:dezgah\w*|aparati)\b/],
      laser: ["Lazer kəsim", /\blazer (?:kesim|kesici|dezgah)\w*\b/], lathe: ["Torna dəzgahı", /\b(?:torna|tokar) dezgah\w*\b/],
      cnc: ["CNC", /\bcnc\b/], line: ["İstehsal xətti", /\bistehsal xett\w*\b/],
    },
  },
  {
    categories: [85], id: "software_type", label: "Biznes proqramı", choices: {
      crm: ["CRM", /\bcrm\b/], erp: ["ERP", /\berp\b/], cash: ["Kassa proqramı", /\bkassa proqram\w*\b/],
      accounting: ["Mühasibat proqramı", /\b(?:1[cс]|muhasibat proqram\w*)(?![\w\u0400-\u04FF])/],
    },
  },
  {
    categories: [137], id: "toy_transport", label: "Oyuncaq nəqliyyat", choices: {
      car: ["Avtomobil", /\b(?:oyuncaq (?:masin|avtomobil)|pultlu masin)\w*\b/], train: ["Qatar", /\bqatar(?:i|lar)?\b/],
      plane: ["Təyyarə", /\bteyyare(?:si|ler)?\b/], boat: ["Gəmi", /\bgemi(?:si|ler)?\b/],
      motorcycle: ["Motosiklet", /\bmotosiklet\w*\b/], excavator: ["Ekskavator", /\bekskavator\w*\b/],
      truck: ["Yük maşını", /\byuk masini\b/], tractor: ["Traktor", /\btraktor\w*\b/],
    },
  },
  {
    categories: [24, 52], id: "medical", label: "Tibbi məhsul", choices: {
      commode: ["Sanitar kreslo", /\b(?:sanitar kreslo|xesteler ucun unitaz|unitazli kreslo)\w*/],
      brace: ["Bandaj və korset", /\b(?:bandaj|korset|ortez)\w*/],
      posture: ["Qamət korrektorları", /\b(?:qamet korrektor|qameti duzeld|dik durus aparati)\w*/],
      breath: ["Alkotester", /\balkotest\w*/],
      antiseptic: ["Dezinfeksiya vasitələri", /\b(?:antiseptik|dezinfeksiyaedici|dezinfeksiya mehlulu)\w*/],
      cover: ["Baxil", /\bbaxil(?:ler|i|leri)?\b/], dressing: ["Bint və sarğı", /\b(?:bint|sargi|tenzif)\w*/],
      wheelchair: ["Əlil arabası", /\b(?:elil arabasi|tekerli oturacaq)\b/], walking: ["Hərəkət vasitələri", /\b(?:asa|qoltuqagaci|rollator|celik)\b/],
      hearing: ["Eşitmə cihazı", /\besitme (?:cihazi|aparati)\b/], nebulizer: ["Nebulizer", /\b(?:nebul[ai]zer|inqalyator)\w*\b/],
      glucose: ["Qlükometr", /\bqlukometr\w*\b/], thermometer: ["Termometr", /\btermometr\w*\b/], pressure: ["Tonometr", /\b(?:tonometr\w*|tezyiq (?:olcen|aparati))\b/],
    },
  },
  {
    categories: [110], id: "craft", label: "Sifarişin növü", choices: {
      portrait: ["Portret", /\bportret\w*\b/], souvenir: ["Suvenir", /\bsuvenir\w*\b/], flowers: ["Buket", /\bbuket\w*\b/],
      knitting: ["Toxunma işi", /\b(?:toxunma|toxuma isleri)\b/], sewing: ["Geyim tikişi", /\b(?:paltar|geyim) tikis\w*\b/],
      alterations: ["Geyim təmiri", /\b(?:(?:paltar|geyim) temir\w*|salvar\w* (?:qisaldilma|daraldilma)\w*)\b/],
      tent: ["Mərasim çadırı", /\b(?:merasim|yas) cadiri\w*\b/], car: ["Mərasim avtomobili", /\bmerasim (?:masin|avtomobil)\w*\b/],
    },
  },
  {
    categories: [127], id: "cleaning_product", label: "Məişət kimyası", choices: {
      laundry: ["Paltaryuma", /\b(?:yuyucu toz|paltaryuma\w*|camasir (?:geli|tozu|yuyucu\w*))\b/],
      dishes: ["Qabyuma", /\b(?:qabyu\w*|qab yuma\w*|qab yuyucu\w*)\b/], surface: ["Səth təmizliyi", /\b(?:seth|suse|doseme|metbex|yag) temizleyici\w*\b/],
      disinfectant: ["Dezinfeksiya", /\bdezinfeksiya\w*\b/], fragrance: ["Qoxulandırıcı", /\b(?:qoxulandirici|hava teravetlendirici\w*)\b/],
      shoes: ["Ayaqqabıya qulluq", /\bayaqqabi (?:kremi|temizleyici\w*|spreyi)\b/],
    },
  },
  {
    categories: [119], id: "door_type", label: "Qapı və hissələri", choices: {
      entrance: ["Giriş qapısı", /\b(?:giris|seyf|col|heyet) qapi\w*\b/], interior: ["Otaq qapısı", /\b(?:otaq|daxili|otaqlararasi) qapi\w*\b/],
      lock: ["Kilid", /\bkilid(?:i|ler|leri)?\b/], handle: ["Qapı dəstəyi", /\bqapi (?:desteyi|destekleri|qulpu)\b/],
      frame: ["Qapı çərçivəsi", /\bqapi (?:cercivesi|qutusu)\b/],
    },
  },
  {
    categories: [129], id: "electric_transport", label: "Elektrik nəqliyyatı", choices: {
      scooter: ["Elektrosamokat", /\b(?:elektro ?samokat|elektrik(?:li)? (?:samokat|skuter))\w*\b/],
      hoverboard: ["Giroskuter", /\b(?:giroskuter|hoverboard)\w*\b/], wheel: ["Monotəkər", /\bmonoteker\w*\b/],
    },
  },
  {
    categories: [8, 36], id: "stationery", label: "Ofis ləvazimatı", choices: {
      folder: ["Qovluq", /\bqovlu[qg]\w*\b/], board: ["Yazı lövhəsi", /\b(?:yazi|marker|maqnitli) lovhe\w*\b/],
      stapler: ["Zımbalayıcı", /\b(?:zimbalayici|stepler)\w*\b/], set: ["Masaüstü dəst", /\bmasaustu dest\w*\b/],
    },
  },
  {
    categories: [118], id: "furniture_use", label: "Mebelin təyinatı", choices: {
      restaurant: ["Restoran və kafe", /\b(?:restoran|kafe|banket)\w*\b/],
      salon: ["Gözəllik salonu", /\b(?:gozellik salonu|berber|salon ucun)\w*\b/],
      medical: ["Tibb müəssisəsi", /\b(?:tibbi|klinika|stomatoloq)\w*\b/],
    },
  },
  {
    categories: [6, 34, 111, 114], id: "wedding_item", label: "Toy geyimi və aksesuarı", choices: {
      dress: ["Gəlinlik", /\bgelinlik(?:ler|leri)?\b/], suit: ["Bəy kostyumu", /\bbey kostyumu\b/],
      tray: ["Xonça", /\bxonca\w*\b/], veil: ["Duvaq", /\bduva[qg]\w*\b/], shoes: ["Gəlin ayaqqabısı", /\bgelin ayaqqabi\w*\b/],
    },
  },
  {
    categories: [141], id: "stroller_part", label: "Araba aksesuarı", choices: {
      cover: ["Yağmurluq", /\byagmurluq\w*\b/], bag: ["Araba çantası", /\b(?:araba|kolyaska) (?:ucun )?canta\w*\b/],
      wheel: ["Ehtiyat təkər", /\b(?:ehtiyat teker|(?:araba|kolyaska) ucun teker)\w*\b/],
    },
  },
];
