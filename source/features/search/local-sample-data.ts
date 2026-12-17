// Numeric keys are public form field IDs. Option strings are the corresponding form indexes.
type Sample = [title: string, price: number, description: string, fields?: Record<number, string | number>, city?: string];
type Group = [categoryId: number, parentId: number, name: string, rows: Sample[]];

// Keep fixture strings out of optimized production bundles.
export const sampleGroups: Group[] = process.env.NODE_ENV === "development" ? [
  [65, 2, "Telefonlar", [
    ["iPhone 15 Pro 256 GB, NFC, 3274 mAh", 1590, "Təbii titan rəngi. 8 GB RAM, iOS, USB-C və 48 MP əsas kamera. İşlənmişdir.", { 41: "3855", 13: "iPhone 15 Pro", 42: "Təbii titan", 43: "256 GB", 8: 0, 9: 1 }],
    ["Samsung Galaxy A54, 128 GB", 430, "8 GB RAM, Android, 5000 mAh. İşlənmiş telefon.", { 13: "Galaxy A54", 43: "128 GB", 8: 0, 9: 1 }],
  ]],
  [117, 8, "Məişət texnikası", [
    ["Soyuducu 350 litr, enerji sinfi A++", 820, "İki kameralı No Frost soyuducu. Hündürlüyü 185 sm, eni 60 sm.", { 105: "3894", 8: 1, 9: 1 }],
    ["Paltaryuyan 8 kq, 1200 dövr/dəq", 630, "Öndən yükləmə, inverter mühərrik. Enerji sinfi A, eni 60 sm.", { 105: "3889", 8: 1, 9: 1 }],
    ["Paltaryuyan 6 kq, 1000 dövr/dəq", 360, "Üstdən yükləmə. Enerji sinfi B, eni 40 sm.", { 105: "3889", 8: 0, 9: 0 }],
    ["Qabyuyan 14 dəst", 770, "Qurutma funksiyası. Enerji sinfi B, səs səviyyəsi 43 dB, eni 60 sm.", { 105: "3893", 8: 1, 9: 1 }],
    ["İnverter kondisioner 12000 BTU", 810, "35 m² otaq üçün. İsitmə rejimi və özünütəmizləmə funksiyası var.", { 105: "3895", 8: 1, 9: 1 }],
    ["Robot tozsoran, 5000 Pa", 420, "LiDAR naviqasiyası, səs səviyyəsi 65 dB.", { 105: "3888", 8: 1, 9: 1 }],
    ["Robot tozsoran filtri", 14, "Dəyişdirilə bilən HEPA filtr.", { 8: 1, 9: 1 }],
  ]],
  [141, 21, "Uşaq arabaları", [
    ["Uşaq arabası, 0-3 yaş, 15 kq", 185, "Qatlana bilən gəzinti arabası. Maksimal yük 15 kq, arabanın çəkisi 7 kq.", { 8: 0, 9: 1 }],
    ["Uşaq arabası üçün yağışlıq", 19, "Şəffaf yağış örtüyü.", { 8: 1, 9: 1 }],
  ]],
  [79, 3, "Mənzillər", [
    ["Nəsimidə kirayə otaq, tələbələr üçün", 260, "Bakı, Nəsimi rayonu. Köhnə tikilidə bir nəfər üçün 16 m² mebelli otaq. Aylıq kirayə.", { 69: "3724", 70: "monthly", 71: "3850", 73: 1, 72: 16, 74: "Nəsimi rayonu" }],
    ["Yasamalda 2 otaqlı mənzil, 64 m²", 185000, "Bakı, Yasamal rayonu. Satış üçün ikiotaqlı mənzil. Qiymət tarixçəsi üçün sınaq elanı.", { 69: "3722", 73: 2, 72: 64, 74: "Yasamal rayonu" }, "Bakı"],
  ]],
  [57, 1, "Avtomobillər", [
    ["Toyota Prius, 2014, 1.8 hibrid", 17900, "Hetçbek, 148 000 km. Avtomobilin satışı üçün yerli sınaq elanı.", { 12: "3841", 13: "Prius", 20: 2014, 16: 1798, 15: "7692", 17: "7676", 18: "3727", 21: 148000, 8: 0 }],
    ["Toyota Corolla, 2018, 1.6", 21800, "Sedan, 92 000 km. Avtomobilin satışı üçün yerli sınaq elanı.", { 12: "3841", 13: "Corolla", 20: 2018, 16: 1598, 15: "7688", 17: "7674", 18: "3725", 21: 92000, 8: 0 }],
  ]],
  [56, 1, "Ehtiyat hissələri və aksesuarlar", [
    ["Toyota Prius əyləc diski", 90, "Toyota Prius üçün ön əyləc diski. Əyləc sistemi üçün yeni ehtiyat hissəsi.", { 10: "4047", 11: "Toyota", 8: 1, 9: 1 }],
    ["Toyota Corolla mühərrik dayağı", 78, "1,6 litrlik mühərrik üçün sağ dayaq, zavod qablaşdırmasında yeni ehtiyat hissəsi.", { 10: "4047", 11: "Toyota", 8: 1, 9: 1 }],
    ["Yay şinləri 205/55 R16, 4 ədəd", 320, "Dörd ədəd yay təkəri. Ölçü 205/55 R16, qiymət dəst üçündür.", { 10: "4050", 11: "Continental", 8: 0, 9: 1 }],
  ]],
  [30, 2, "Elektronika · Ümumi", [
    ["iPhone 15 üçün telefon qabı", 18, "Şəffaf silikon kabro. Kamera ətrafı qoruyucu haşiyəlidir.", { 8: 1, 9: 1 }],
    ["Samsung Galaxy A54 ekranı", 95, "Telefon üçün çərçivəli displey modulu. Quraşdırma qiymətə daxil deyil.", { 8: 1, 9: 1 }],
  ]],
  [60, 1, "Qeydiyyat nişanları", [
    ["77-LP-727", 3200, "Eyni region və seriya üzrə yuxarı qiymət həddinin sınağı.", undefined, "Bakı"],
    ["10-RM-888", 5600, "Üç eyni rəqəm olan iki sıralı görünüş nümunəsi.", undefined, "Sumqayıt"],
    ["90-YD-123", 2350, "Ardıcıl rəqəmlərlə axtarış nümunəsi.", undefined, "Bakı"],
    ["99-VE-009", 1700, "İki sıfırla başlayan nömrə nümunəsi.", undefined, "Gəncə"],
    ["50-KK-482", 1150, "Eyni hərflərlə axtarış nümunəsi.", undefined, "Sumqayıt"],
    ["77-SK-705", 1500, "Eyni regionda fərqli seriya nümunəsi.", undefined, "Bakı"],
    ["77-LP-726", 3199, "Eyni region və seriya üzrə aşağı qiymət həddinin sınağı.", undefined, "Bakı"],
  ]],
  [71, 2, "Nömrələr və SIM-kartlar", [
    ["050 707 01 01 · Azercell", 120, "Yadda qalan təkrarlı sonluq. Nömrə yalnız filtr sınağı üçündür.", { 53: "4121", 54: "0507070101", 8: 1, 9: 0 }],
    ["050 717 02 02 · Azercell", 175, "İkili sonluq. Nömrə yalnız filtr sınağı üçündür.", { 53: "4121", 54: "0507170202", 8: 0, 9: 0 }],
    ["055 747 07 07 · Bakcell", 190, "Təkrarlanan rəqəmlər. Nömrə yalnız filtr sınağı üçündür.", { 53: "4122", 54: "0557470707", 8: 1, 9: 0 }],
    ["070 757 08 08 · Nar", 210, "Qoşa sonluq. Nömrə yalnız filtr sınağı üçündür.", { 53: "4123", 54: "0707570808", 8: 0, 9: 0 }],
    ["050 727 03 03", 220, "Bir boş mövqe ilə axtarış nümunəsi.", { 54: "0507270303" }],
    ["050 770 04 04", 150, "Təkrarlanan rəqəmlərlə axtarış nümunəsi.", { 54: "0507700404" }],
    ["050 067 05 05", 90, "Abunəçi nömrəsinin ilk sıfırını qoruyan nümunə.", { 54: "0500670505" }],
    ["051 737 06 06", 130, "Qrup prefiksi üçün nümunə.", { 54: "0517370606" }],
    ["050 012 34 67", 160, "İlk sıfır və 67 sonluğunun birlikdə yoxlanması.", { 54: "0500123467" }],
    ["050 413 58 67", 185, "Aralıq rəqəmləri sərbəst buraxılan axtarış nümunəsi.", { 54: "0504135867" }],
    ["055 012 34 67", 145, "Eyni sonluqla fərqli prefiks nümunəsi.", { 54: "0550123467" }],
  ]],
  [84, 3, "Xaricdə əmlak", [
    ["Batumi şəhərində satılan mənzil, 62 m²", 155000, "Dənizə yaxın, ikiotaqlı və eyvanlı mənzil.", { 82: "3873", 83: 62 }, "Batumi"],
    ["İstanbulda kirayə studiya, 38 m²", 1050, "Kadıköydə metroya yaxın, mebelli studiya. Qiymət bir ay üçündür.", { 82: "3874", 83: 38 }, "İstanbul"],
  ]],
  [93, 4, "Logistika", [
    ["Şəhərdaxili yükdaşıma xidməti", 45, "Mebel və məişət texnikasının qapıdan qapıya daşınması.", { 91: "40747" }],
    ["Ekspress kuryer xidməti", 8, "Kiçik bağlama və sənədlərin şəhər daxilində çatdırılması.", { 91: "40751" }],
  ]],
  [96, 4, "Avtoservis və diaqnostika", [
    ["Avtomobilin kompüter diaqnostikası", 30, "Elektron sistemlər yoxlanılır, diaqnostika nəticələri təqdim edilir.", { 92: "42339" }],
    ["Avtomobilə texniki xidmət", 25, "Mühərrik yağı və filtrin dəyişdirilməsi üçün iş haqqı.", { 92: "42338" }],
  ]],
  [98, 4, "Avadanlıqların quraşdırılması", [
    ["Kondisioner quraşdırılması", 80, "Divar tipli kondisioner montajı. İşə 6 ay zəmanət verilir."],
    ["Müşahidə kamerası montajı", 35, "Kamera quraşdırılır və görüntü sazlanır. Qiymət bir kamera üçündür."],
  ]],
  [99, 4, "Mühasibat xidmətləri", [
    ["Onlayn mühasibat uçotu", 110, "Kiçik biznes üçün aylıq hesabat və ödənişlərin uçotu."],
    ["Ofisdə vergi bəyannaməsinin hazırlanması", 45, "Fərdi sahibkarlar üçün rüblük hesabat."],
  ]],
  [100, 4, "Musiqi, əyləncə və tədbirlər", [
    ["Toy və nişan üçün aparıcı", 350, "Mərasim proqramının hazırlanması və aparıcılıq."],
    ["Ad günü üçün canlı musiqi", 160, "İki musiqiçi ilə bir saatlıq akustik proqram."],
  ]],
  [101, 4, "Qidalanma, keyterinq", [
    ["Ofis üçün keyterinq", 18, "Furşet menyusu bir nəfər üçündür. Çatdırılma var.", { 9: 1 }],
    ["Ad günü tortu sifarişi", 32, "Giləmeyvəli biskvit tortu, qiymət bir kiloqram üçündür. Çatdırılma yoxdur.", { 9: 0 }],
  ]],
  [103, 4, "Gözəllik, sağlamlıq", [
    ["Evdə manikür xidməti", 28, "Usta ünvana gəlir. Alətlər və materiallar qiymətə daxildir."],
    ["Salonda saç kəsimi", 20, "Saç ustası əvvəlcədən razılaşdırılan saatda qəbul edir."],
  ]],
  [104, 4, "Dayələr, baxıcılar", [
    ["Gündüz uşaq baxıcısı", 50, "Dayə xidməti həftəiçi 09:00–17:00 arasıdır. Qiymət bir gün üçündür."],
    ["Yaşlılara qulluq, gecə növbəsi", 65, "Gecə saatlarında gündəlik məişət işlərinə kömək."],
  ]],
  [105, 4, "Tibbi xidmətlər", [
    ["Fizioterapiya və reabilitasiya", 45, "Mərkəzdə fərdi qəbul. Qiymət bir seans üçündür."],
    ["Tibb bacısı xidməti", 30, "Tibb bacısı əvvəlcədən razılaşdırılan vaxtda ünvana gəlir."],
  ]],
  [108, 4, "Sığorta xidmətləri", [
    ["İcbari avtomobil sığortası", 75, "Sənədləşmə ofisdə aparılır."],
    ["Könüllü səyahət sığortası", 24, "Bir həftəlik səfər üçün onlayn müraciət."],
  ]],
  [110, 4, "Digər", [
    ["Geyim təmiri və dərzi xidməti", 15, "Şalvarın ölçüyə uyğun qısaldılması və paltar tikişi."],
    ["Sifarişlə əl işləri", 25, "Sifarişlə suvenir və toxunma çantalar hazırlanır."],
    ["Mərasim çadırı icarəsi", 180, "Mərasim xidmətləri üçün masa və oturacaqlarla birgə çadır."],
  ]],
  [112, 6, "Sağlamlıq və gözəllik", [
    ["Keramika örtüklü saç feni", 65, "İki sürət, üç temperatur rejimi və diffuzor.", { 99: "7677", 46: "Saç feni", 100: "Uniseks", 8: 1, 9: 1 }],
    ["Sitrus ətirli qadın ətri, 50 ml", 42, "Şüşə flakonda, qutusunda saxlanılıb.", { 99: "3928", 46: "Ətir", 100: "Qadın", 8: 1, 9: 0 }],
  ]],
  [115, 6, "Tütün qızdırıcıları və aksesuarları", [
    ["Cihaz üçün qoruyucu qab", 12, "Yumşaq silikon örtük, boz rəng.", { 104: "35376", 8: 1, 9: 1 }],
    ["Fermuarlı saxlama çantası", 9, "İki bölməli aksesuar çantası.", { 104: "35376", 8: 0, 9: 0 }],
  ]],
  [119, 8, "Təmir və tikinti", [
    ["Palıd rəngli otaq qapısı", 240, "Ölçüsü 90 × 210 sm. Çərçivə və dəstək daxildir.", { 108: "3876", 46: "Qapı", 107: "Otaq qapısı", 9: 1 }],
    ["Mətbəx üçün qarışdırıcı kran", 55, "Dönər başlıqlı, paslanmayan poladdan hazırlanıb.", { 108: "3877", 46: "Kran", 107: "Mətbəx kranı", 9: 0 }],
  ]],
  [123, 8, "Ev və bağ üçün işıqlandırma", [
    ["Şüşə asma çilçıraq", 95, "Üç lampalı tavan işığı, hündürlüyü tənzimlənir.", { 112: "33051", 8: 1, 9: 1 }],
    ["Oxu masası üçün lampa", 18, "Metal gövdəli, əyilən qollu masaüstü çıraq.", { 112: "33053", 8: 0, 9: 0 }],
  ]],
  [124, 8, "Ev tekstili", [
    ["Pambıq dəsmal dəsti", 24, "İki böyük və iki kiçik dəsmal.", { 113: "33035", 46: "Hamam dəsmalı", 8: 1, 9: 1 }],
    ["Qonaq otağı üçün pərdə", 40, "Eni 3 metr, açıq bej rəngdə.", { 113: "38729", 46: "Pərdə", 8: 0, 9: 0 }],
  ]],
  [127, 8, "Ev təsərrüfatı malları", [
    ["Şəffaf saxlama qutuları", 22, "Qapaqlı üç orqanayzer, hər biri 8 litrdir.", { 116: "38162", 8: 1, 9: 1 }],
    ["Qatlanan ütü masası", 32, "Hündürlüyü tənzimlənən masa, pambıq örtüklə.", { 116: "38160", 8: 0, 9: 0 }],
    ["Mətbəx üçün yağ təmizləyici, 500 ml", 7, "Püskürdücülü qabda məişət təmizləyicisi.", { 116: "38163", 8: 1, 9: 1 }],
    ["Ofis üçün sənəd qovluqları, 5 ədəd", 14, "A4 formatlı sənədlər üçün rəngli plastik dəftərxana qovluqları.", { 116: "38162", 8: 1, 9: 1 }],
  ]],
  [128, 8, "Ərzaq", [
    ["Dağ çiçəyi balı, 1 kq", 35, "Şüşə bankada qablaşdırılmış bal.", { 117: "37731", 9: 1 }],
    ["Lənkəran qara çayı, 250 q", 8, "İri yarpaqlı, əlavəsiz qara çay.", { 117: "37733", 9: 0 }],
  ]],
  [156, 22, "Heyvanlar üçün məhsullar və yemlər", [
    ["Pişik üçün daşıma çantası", 32, "Torlu yan hissələr, çıxarılan altlıq.", { 135: "35654", 9: 1 }],
    ["Paslanmayan yem qabı", 9, "Sürüşməyən rezin altlıq, həcmi 750 ml.", { 135: "35656", 9: 0 }],
  ]],
  [159, 22, "K/t heyvanları", [
    ["Saanen cinsli keçi", 390, "İki yaşlı süd keçisidir.", { 9: 1 }, "Şəki"],
    ["Qala cinsli quzu", 240, "Beş aylıq quzu, təsərrüfatdan götürülür.", { 9: 0 }, "Şamaxı"],
  ]],
  [160, 22, "Dovşanlar", [
    ["Mini lop dovşanı", 65, "Dörd aylıq, ağ və boz rəngli dovşan.", { 9: 1 }],
    ["Angora dovşanı", 90, "Altı aylıq, uzun tüklü dovşan.", { 9: 0 }],
  ]],
  [161, 22, "Gəmiricilər", [
    ["Suriya hamsteri", 18, "İki aylıq, qum rəngli hamster.", { 9: 1 }],
    ["Dəniz donuzcuğu", 40, "Üç aylıq, hamar tüklüdür.", { 9: 0 }],
  ]],
  [162, 22, "Atlar", [
    ["Qarabağ atı", 8500, "Beş yaşlı, şabalıdı rəngli at.", { 9: 1 }, "Ağdam"],
    ["Dilbaz cinsli at", 6200, "Dörd yaşlı, gəzintiyə öyrəşmiş at.", { 9: 0 }, "Qazax"],
  ]],
  [163, 22, "Tısbağalar", [
    ["Akvariumda saxlanılan su tısbağası", 35, "Akvarium altlığı ilə birlikdə verilir.", { 9: 1 }],
    ["Su tısbağası və terrarium", 75, "Kiçik terrarium və ada dəstə daxildir.", { 9: 0 }],
  ]],
  [164, 22, "Digər heyvanlar", [
    ["Ev ilbizi", 10, "Şəffaf saxlama qabı ilə birlikdə.", { 9: 1 }],
    ["Dekorativ ilbizlər", 18, "İki ədəd, şəxsən təhvil verilir.", { 9: 0 }],
  ]],
  [131, 17, "Kolleksiyalar", [
    ["Azərbaycan poçt markaları", 40, "Albomda 36 ədəd müxtəlif buraxılış.", { 119: "3998", 9: 1 }],
    ["Caz musiqisi, vinil plastinka", 28, "Orijinal üzlüyü ilə, hər iki tərəfi oxunur.", { 119: "3995", 9: 0 }],
  ]],
  [135, 17, "Tanışlıq", [
    ["Kitab həvəskarı ilə dostluq", 0, "29 yaşım var. Kitab müzakirələri və şəhər gəzintiləri üçün dost axtarıram.", { 123: "4096", 124: "4072", 125: 29 }],
    ["Ciddi münasibət üçün tanışlıq", 0, "34 yaşım var. Təbiət gəzintilərini və klassik musiqini sevirəm.", { 123: "4097", 124: "4071", 125: 34 }],
  ]],
  [136, 17, "Biletlər və səyahət", [
    ["Kamera musiqisi konsertinə bilet", 28, "Parterdə bir yer, axşam seansı.", { 126: "3985" }],
    ["Teatr tamaşasına iki bilet", 40, "Yanaşı iki oturacaq. Qiymət hər iki bilet üçündür.", { 126: "3986" }],
  ]],
  [138, 21, "Uşaq geyimi", [
    ["Qız uşağı üçün pambıq don", 27, "Açıq mavi, 116 sm boy üçün.", { 128: "3944", 95: "Don", 65: "116", 8: 1, 9: 1 }],
    ["Oğlan uşağı üçün gödəkçə", 22, "Yüngül yaz gödəkçəsi, boy 128 sm.", { 128: "3950", 95: "Gödəkçə", 65: "128", 8: 0, 9: 0 }],
  ]],
  [139, 21, "Məktəblilər üçün", [
    ["Riyaziyyat dərsliyi, 7-ci sinif", 7, "Səhifələri tamdır, üz qabığında istifadə izi var.", { 129: "7662", 8: 0, 9: 0 }],
    ["Məktəbli çantası, 18 litr", 36, "İki bölməli, enli çiyin qayışları var.", { 129: "7659", 8: 1, 9: 1 }],
  ]],
  [143, 21, "Qidalanma oturacaqları", [
    ["Qatlanan qidalanma oturacağı", 110, "Çıxarılan nimçə və tənzimlənən ayaqaltı.", { 8: 1, 9: 1 }],
    ["Taxta uşaq yemək stulu", 60, "Təbii ağacdan hazırlanıb, açıq rəngdədir.", { 8: 0, 9: 0 }],
  ]],
  [144, 21, "Uşaq mebeli", [
    ["Uşaq yazı masası", 95, "Eni 100 sm, siyirməli ağ masa.", { 131: "41384", 8: 1, 9: 1 }],
    ["Uşaq otağı üçün kitab rəfi", 48, "Üç mərtəbəli, alçaq taxta rəf.", { 131: "41387", 8: 0, 9: 0 }],
  ]],
  [145, 21, "Yürütəclər", [
    ["Taxta itələmə arabası", 55, "Rəngli kublarla birlikdə yürütəc.", { 8: 1, 9: 1 }],
    ["Qatlanan yürütəc", 30, "Təkərləri səssizdir, hündürlüyü tənzimlənir.", { 8: 0, 9: 0 }],
  ]],
  [146, 21, "Avtomobil oturacaqları", [
    ["ISOFIX uşaq avtomobil oturacağı", 220, "Başaltısı tənzimlənir, 15–36 kq üçün.", { 8: 1, 9: 1 }],
    ["Avtomobil üçün yüksəldici oturacaq", 65, "Çıxarılan və yuyulan örtüklə.", { 8: 0, 9: 0 }],
  ]],
  [147, 21, "Hamam və gigiyena", [
    ["Qatlanan uşaq vannası", 40, "Termometr və sabun qabı ilə birlikdə.", { 132: "41465", 8: 1, 9: 1 }],
    ["Uşaq güvəci", 12, "Çıxarılan iç hissəsi var.", { 132: "41467", 8: 0, 9: 0 }],
  ]],
  [148, 21, "Uşaq qidası və bəslənməsi", [
    ["Silikon bəslənmə dəsti", 22, "Qab, qaşıq və önlükdən ibarət yeni dəst.", { 133: "41393", 8: 1, 9: 1 }],
    ["Şüşə sterilizatoru", 56, "İki şüşə üçün elektrikli model.", { 133: "41394", 8: 0, 9: 0 }],
  ]],
  [149, 21, "Uşaq daşıyıcıları", [
    ["Yumşaq uşaq daşıyıcısı", 85, "Tənzimlənən bel kəməri və pambıq üzlük.", { 8: 1, 9: 1 }],
    ["Pambıq uşaq slinqi", 32, "Boz rəngli, uzunluğu 4,5 metrdir.", { 8: 0, 9: 0 }],
  ]],
  [150, 21, "Manejlər", [
    ["Qatlanan səyahət maneji", 120, "Daşıma çantası ilə, 120 × 60 sm.", { 8: 1, 9: 1 }],
    ["Tor üzlü oyun maneji", 75, "Kvadrat formalı, yuyulan altlıqlı.", { 8: 0, 9: 0 }],
  ]],
  [151, 21, "Sürüşkənlər və meydançalar", [
    ["Bağ üçün uşaq sürüşkəni", 145, "Uzunluğu 1,5 metrdir, yığılıb açılır.", { 9: 1 }],
    ["Həyətdə oyun meydançası", 420, "Yelləncək və sürüşkənli dəst, yerindən götürülür.", { 9: 0 }],
  ]],
  [152, 21, "Uşaq tekstili", [
    ["Uşaq yataq dəsti", 42, "Pambıq mələfə və iki yastıq üzü.", { 8: 1, 9: 1 }],
    ["Uşaq üçün toxunma pled", 24, "Ölçüsü 90 × 120 sm, açıq sarı rəngdə.", { 8: 0, 9: 0 }],
  ]],
  [153, 21, "Digər", [
    ["Uşaq otağı üçün boyölçən", 15, "Divara asılan, taxta başlıqlı ölçü lenti.", { 9: 1 }],
    ["Uşaq əşyaları üçün səbət", 12, "Qatlanan, parçadan hazırlanmış səbət.", { 9: 0 }],
  ]],
  [35, 7, "Kompüterlər · Ümumi", [
    ["Masaüstü kompüter, Ryzen 5", 840, "16 GB RAM və 512 GB SSD ilə kompakt sistem bloku.", { 8: 1, 9: 1 }],
    ["Ofis kompüteri, Core i5", 320, "8 GB RAM, 256 GB SSD, klaviatura və siçan.", { 8: 0, 9: 0 }],
  ]],
  [38, 10, "Təmir tikinti · Ümumi", [
    ["Divar üçün dekorativ panel", 26, "Açıq palıd rəngli, 120 × 60 sm ölçülü panel.", { 8: 1, 9: 1 }],
    ["Alüminium nərdivan", 65, "Altı pilləli, qatlanan model.", { 8: 0, 9: 0 }],
  ]],
  [39, 11, "Zoo məhsullar · Ümumi", [
    ["Pişik üçün yumşaq yuva", 35, "Dairəvi, çıxarılan yastıqlı model.", { 8: 1, 9: 1 }],
    ["İt üçün səyahət qəfəsi", 58, "Metal qapılı, orta ölçülü daşıma qəfəsi.", { 8: 0, 9: 0 }],
  ]],
  [40, 12, "Bazarlıq · Ümumi", [
    ["Parça alış-veriş çantaları", 10, "Üç rəngdə pambıq çanta dəsti.", { 8: 1, 9: 1 }],
    ["Qatlanan bazar arabası", 30, "İki təkər və çıxarılan suya davamlı çanta.", { 8: 0, 9: 0 }],
  ]],
  [41, 13, "Avadanlıqlar · Ümumi", [
    ["Restoran üçün konveksiya sobası", 1450, "Dörd sinili, paslanmayan polad korpuslu soba.", { 8: 1, 9: 1 }],
    ["Çörək sexi üçün xəmiryoğuran", 680, "20 litrlik qab, iki sürət rejimi.", { 8: 0, 9: 0 }],
  ]],
  [42, 14, "Ehtiyat hissələri və aksesuarlar · Ümumi", [
    ["Avtomobil üçün salon ayaqaltıları", 55, "Dörd hissəli rezin dəst.", { 8: 1, 9: 1 }],
    ["Universal dam baqajı", 125, "Alüminium rels və montaj dəsti daxildir.", { 8: 0, 9: 0 }],
  ]],
  [43, 15, "Geyimlər (Kişi, Qadın, Uşaq) · Ümumi", [
    ["Qadın üçün kətan köynək", 39, "Ağ rəng, M ölçü, uzunqol model.", { 8: 1, 9: 1 }],
    ["Kişi üçün yun palto", 85, "Tünd göy rəng, L ölçü.", { 8: 0, 9: 0 }],
  ]],
  [44, 16, "Gözəllik və Sağlamlıq · Ümumi", [
    ["Üz üçün nəmləndirici krem", 28, "Ətirsiz, bağlı qablaşdırmada, 50 ml.", { 8: 1, 9: 1 }],
    ["İşıqlı kosmetik güzgü", 36, "USB şarjlı, dairəvi masaüstü güzgü.", { 8: 0, 9: 0 }],
  ]],
  [45, 17, "Hobbi və Asudə · Ümumi", [
    ["Şahmat dəsti", 55, "Taxta fiqurlar və qatlanan lövhə.", { 8: 1, 9: 1 }],
    ["Səyahət üçün bel çantası", 49, "35 litr həcmli, yağış örtüklü model.", { 8: 0, 9: 0 }],
  ]],
  [46, 18, "İş elanları · Ümumi", [
    ["Yay mövsümü üçün satış köməkçisi", 650, "Tam iş günü. Qiymət aylıq əməkhaqqıdır."],
    ["Yarımştat dizayner vakansiyası", 550, "Həftədə beş gün, günün ikinci yarısı."],
  ]],
  [47, 19, "Outlet · Ümumi", [
    ["Outlet kolleksiyasından idman ayaqqabısı", 65, "41 ölçü, sonuncu cüt, orijinal qutuda.", { 8: 1, 9: 1 }],
    ["Vitrin nümunəsi, masa lampası", 25, "Sərgidə nümayiş olunub, metal gövdəlidir.", { 8: 0, 9: 0 }],
  ]],
  [49, 21, "Uşaq üçün · Ümumi", [
    ["Uşaq otağı üçün gecə işığı", 25, "İşıq gücü tənzimlənir, isti tonludur.", { 8: 1, 9: 1 }],
    ["Rəsm üçün uşaq molberti", 38, "İkitərəfli yazı lövhəsi və təbaşir rəfi.", { 8: 0, 9: 0 }],
  ]],
  [50, 22, "Heyvanlar · Ümumi", [
    ["Quş üçün taxta yuva", 20, "Təbii şam ağacından, çıxarılan qapaqla.", { 8: 1, 9: 1 }],
    ["Akvarium üçün su filtri", 35, "80 litrlik akvarium üçün daxili filtr.", { 8: 0, 9: 0 }],
  ]],
  [51, 23, "Hazır Bizneslər · Ümumi", [
    ["İşlək kiçik qəhvəxana", 17500, "Avadanlıq və mebel daxil olmaqla 35 m² məkan.", { 8: 0, 9: 0 }],
    ["Onlayn hədiyyə mağazası", 4200, "Hazır kataloq və qablaşdırma ehtiyatı ilə.", { 8: 0, 9: 0 }],
  ]],
  [52, 24, "Tibbi Məhsullar · Ümumi", [
    ["Elektron termometr", 18, "Rəqəmsal ekranlı, bağlı qutuda.", { 8: 1, 9: 1 }],
    ["Qatlanan əlil arabası", 190, "Çıxarılan ayaqaltılar və əl əyləci.", { 8: 0, 9: 0 }],
  ]],
  [53, 25, "Qızıl Zinət Əşyaları · Ümumi", [
    ["585 əyarlı qızıl sırğa", 310, "Sadə halqa modeli, çəkisi 2,4 qramdır.", { 8: 1, 9: 1 }],
    ["Qızıl kulon, 1,8 qram", 220, "585 əyar, zəncirsiz təqdim edilir.", { 8: 0, 9: 0 }],
  ]],
  [54, 26, "Restoranlar, Kafelər · Ümumi", [
    ["Kafe üçün səhər yeməyi menyusu", 15, "Bir nəfərlik pendir, yumurta və çay dəsti.", { 9: 1 }],
    ["İki nəfərlik nahar menyusu", 32, "Şorba, isti yemək və içki daxildir.", { 9: 0 }],
  ]],
  [55, 27, "Qida Məhsulları · Ümumi", [
    ["Fındıq ləpəsi, 1 kq", 19, "Qovrulmamış fındıq, vakuum qablaşdırmada.", { 9: 1 }],
    ["Ərik qurusu, 500 q", 9, "Şəkər əlavə olunmadan qurudulub.", { 9: 0 }],
  ]],
  [28, 28, "İdman və əyləncə", [
    ["Fitnes üçün yoqa döşəyi", 32, "Sürüşməyən örtük, qalınlığı 8 mm.", { 7: "4017", 8: 1, 9: 1 }],
    ["Stolüstü tennis dəsti", 25, "İki raketka, üç top və daşıma qabı.", { 7: "4015", 8: 0, 9: 0 }],
  ]],
  [82, 3, "Obyektlər və ofislər", [
    ["İcarəyə verilən anbar, 180 m²", 1200, "Keşlədə, geniş girişli və ayrıca yükləmə sahəsi olan anbar. Aylıq icarə haqqı göstərilib.", { 80: "4166", 81: "4163", 79: "Keşlə" }],
  ]],
  [74, 2, "Ofis avadanlığı və istehlak materialları", [
    ["A4 sənədlər üçün laminator", 85, "Ofis üçün kompakt laminator, 80–125 mikron qalınlığında plyonka ilə işləyir.", { 61: "3980", 8: 1, 9: 1 }],
  ]],
  [118, 8, "Mebellər", [
    ["Sifarişlə mətbəx mebeli", 370, "Ölçüyə uyğun dolab və siyirmələr. Qiymət bir metr üçün hesablanıb.", { 106: "7454", 46: "Mətbəx dolabı", 107: "Modul mebel", 8: 1, 9: 1 }],
    ["Gözəllik salonu üçün bərbər kreslosu", 260, "Hündürlüyü tənzimlənən, metal ayaqlı kreslo.", { 106: "3883", 46: "Kreslo", 107: "Bərbər kreslosu", 8: 0, 9: 0 }],
    ["Restoran üçün dördnəfərlik masa", 145, "Taxta səthli masa, 120 × 75 sm. Oturacaqlar ayrıca satılır.", { 106: "3885", 46: "Masa", 107: "Yemək masası", 8: 1, 9: 1 }],
  ]],
  [129, 17, "İdman və asudə", [
    ["Qatlanan elektrikli samokat", 425, "Şəhər gəzintisi üçün 350 Vt mühərrikli model, şarj cihazı ilə.", { 7: "4016", 8: 0, 9: 1 }],
  ]],
  [132, 17, "Musiqi alətləri", [
    ["Tut ağacından hazırlanmış tar", 390, "Milli musiqi aləti, çanta və mizrabı ilə birlikdə verilir.", { 120: "4005", 8: 0, 9: 1 }],
  ]],
  [133, 17, "Kitab və jurnallar", [
    ["Azərbaycan dilində bədii ədəbiyyat toplusu", 32, "Dörd kitabdan ibarət hekayə və roman toplusu.", { 121: "4020", 9: 1 }],
    ["Uşaq kitablarını pulsuz verirəm", 0, "Beş nağıl kitabı yaxşı vəziyyətdədir. Kitabları yerindən götürmək olar.", { 121: "4020", 9: 0 }],
  ]],
  [111, 6, "Geyim və ayaqqabılar", [
    ["Sədəf rəngli gəlinlik, 38 ölçü", 340, "Sadə biçimli uzun toy geyimi, duvaqla birlikdə.", { 94: "3932", 95: "Don", 96: "Gəlinlik", 65: "38", 8: 0, 9: 0 }],
  ]],
  [165, 18, "Vakansiyalar", [
    ["Restorana aşpaz tələb olunur", 1100, "İsti yeməklər bölməsində növbəli iş. Bir ildən üç ilədək təcrübə tələb olunur.", { 137: "7919", 138: "Aşpaz", 139: "37725", 140: "8263", 141: "8276", 142: "8289", 144: 0 }],
    ["Şəhərdaxili çatdırılma üçün kuryer", 750, "Piyada kuryer üçün tam iş günü. Təcrübə tələb olunmur.", { 137: "7909", 138: "Kuryer", 139: "37725", 140: "8261", 141: "8274", 142: "8290", 144: 0 }],
  ]],
  [166, 18, "İş axtarıram", [
    ["İnzibati iş üzrə administrator iş axtarır", 850, "Ofis idarəçiliyində iki il təcrübəm var. Tam iş qrafiki ilə çalışa bilərəm.", { 145: "8089", 138: "Administrator", 146: "8265", 147: "8271", 148: "8280", 144: 0 }],
  ]],
  [157, 22, "Akvariumlar və balıqlar", [
    ["Akvarium üçün xarici filtr", 85, "150 litrlik akvarium üçün səssiz nasos və şlanq dəsti.", { 9: 1 }],
  ]],
  [85, 4, "Biznes üçün avadanlıq", [
    ["Restoran üçün elektrik qril", 740, "Paslanmayan poladdan hazırlanmış iki gözlü peşəkar qril.", { 84: "4039", 85: "Qril", 8: 1, 9: 1 }],
    ["Mebel istehsalı üçün CNC frez dəzgahı", 5300, "Taxta panellərin emalı üçün dəzgah, iş sahəsi 130 × 250 sm.", { 84: "4041", 85: "Frez dəzgahı", 8: 0, 9: 0 }],
    ["Mağaza üçün kassa proqramı", 160, "Proqram təminatı satış və anbar uçotunu birləşdirir. Bir iş yeri üçün lisenziya.", { 84: "38744", 85: "Kassa proqramı", 8: 1, 9: 0 }],
  ]],
  [137, 21, "Oyuncaqlar", [
    ["Taxta relsli oyuncaq qatar", 46, "Lokomotiv, üç vaqon və 16 hissəli rels dəsti.", { 127: "41521", 8: 1, 9: 1 }],
  ]],
] : [];
