# Axtar.az biznes paketləri üzrə iş planı

6 paket · 6 istiqamət · 45 xidmət · 81 funksiya

Bu sənəd komanda üçündür. Nömrələr xidmət siyahısındakı mövqeyi yox, kataloqdakı sabit funksiya kodunu göstərir. Paket sütununda funksiyanın ilk dəfə hansı paketdə verildiyi yazılıb. Daha yuxarı paketlərdə də həmin imkan var.

## İndi nə edirik?

1. Biznesin təsdiqi, elan limiti, reklam endirimi və balansı birlikdə yoxlayırıq. Hər ödəniş yalnız bir dəfə hesablanmalıdır.
2. Alıcı elanı axtarışdan tapıb ünvanı açmalı, satıcıya birbaşa yaza və ya zəng edə bilməlidir.
3. Real ödənişə keçməzdən əvvəl xidmətin göstərildiyini, satıcının hüquqlarını və ödəniş tarixçəsini sınaq hesabında təsdiqləyirik. Yoxlanmayan imkanı satış vədi kimi təqdim etmirik.

## Hazırda nə var?

- **Brauzer sınağı** — 81 funksiya
- **Bunlardan 5-i üçün** komanda və xidmət şərtləri də təsdiqlənməlidir.

**Sınaq** brauzerdə yerli məlumatla işləyən axını bildirir. Əvvəl yalnız interfeysi olan 38 funksiya üçün [brauzer sınağı və serverə qalan işlər](biznes-38-backend.md) ayrıca verilib. 81 funksiyanın hamısı real müştəri hesabları ilə təsdiqlənməyib. **Razılaşma** üçün məsul əməkdaş və xidmət şərtləri müəyyən edilməlidir.

## P0 — İlk buraxılış üçün vacibdir (18)

| № | Funksiya | İlk paket | Vəziyyət | Nə etmək lazımdır? |
|---:|---|---|---|---|
| 1 | Biznes səhifəsi | Start | Sınaq | Biznesi yaradın, təsdiqdən sonra müştəri kimi açın. |
| 2 | Biznes səhifənizin linki | Start | Sınaq | Keçid dəyişməsin və yalnız təsdiqlənmiş səhifəni açsın. |
| 3 | Loqo | Start | Sınaq | Şəkli dəyişib yadda saxlayın. Köhnə loqo kartda qalmasın. |
| 4 | Örtük şəkli | Start | Sınaq | Şəklin mobil və geniş ekranda kəsilməsini yoxlayın. |
| 5 | Qısa tanıtım cümləsi | Start | Sınaq | Mətni dəyişəndə kartda və axtarışda da yenilənsin. |
| 6 | Haqqımızda | Start | Sınaq | Düzəliş sahibkar təsdiqə göndərəndə saxlanılsın. |
| 7 | Məhsullar | Start | Sınaq | Yalnız aktiv məhsullar doğru qiymətlə görünsün. |
| 8 | Xidmətlər | Start | Sınaq | Xidmət elanını biznesdə və axtarışda tapın. |
| 9 | Elan yerləşdirmək | Start | Sınaq | Bir dərc limitdən bir dəfə çıxsın. Təkrar sorğu ikinci dəfə sayılmasın. |
| 10 | Ünvan və xəritə | Start | Sınaq | Ünvanı xəritədə açın və qəsəbəni yoxlayın. |
| 11 | İş saatları | Start | Sınaq | Bağlı günləri, şənbə saatlarını və Bakı vaxtını yoxlayın. |
| 12 | Sosial şəbəkələr | Start | Sınaq | Yalnız doldurulmuş, işlək keçidləri göstərin. |
| 13 | Telefon nömrəsi | Start | Sınaq | Əlaqə nömrəsini əvvəl gizlədin. Açmağı və zəng düyməsini ayrı sayın. |
| 14 | WhatsApp-da yazmaq | Start | Sınaq | Söhbət biznesin seçdiyi nömrə ilə açılsın. |
| 15 | Axtar.az-da yazmaq | Start | Sınaq | Mesaj elan seçmədən düzgün biznesin hesabına çatsın. |
| 17 | Baxış sayı | Start | Sınaq | Profil və elan baxışlarını təkrarsız toplayın. Bölgünü yalnız sahibkar görsün. |
| 18 | Reklamı idarə etmək | Start | Sınaq | Tarifi server hesablasın. Endirimdən sonra balansı çıxın və yalnız fərqi tutun. |
| 19 | Problemi bildirmək və cavabı izləmək | Start | Sınaq | Dəstək keçidini açın və düzgün ünvana getdiyini yoxlayın. |

## P1 — Gündəlik işi asanlaşdırır (33)

| № | Funksiya | İlk paket | Vəziyyət | Nə etmək lazımdır? |
|---:|---|---|---|---|
| 16 | İzləmək və paylaşmaq | Start | Sınaq | İzləmə hesabda qalsın. Paylaşılmış keçid doğru səhifəni açsın. |
| 20 | Gördüyümüz işlər | Plus | Sınaq | İş nümunəsinin mətnini və şəklini dəyişib yenidən açın. |
| 21 | Şəkillər və videolar | Plus | Sınaq | Şəkil və videoların sırasını dəyişib saxlayın. |
| 22 | Rəylər və ulduzlar | Plus | Sınaq | Rəyi yalnız daxil olmuş istifadəçi yazsın. Təkrar qiymətə nəzarət edin. |
| 23 | Rəyə cavab vermək | Plus | Sınaq | Təsdiqlənmiş rəyə cavabın önbaxışı var. Dərc üçün müəllifin icazəsini yoxlayın, cavabı saxlayın və rəyə bağlayın. |
| 26 | Tez-tez verilən suallar | Plus | Sınaq | Sual və cavablar sıralanır və önbaxışda açılır. Serverdə biznesə görə saxlayın və yalnız təsdiqlənmiş siyahını eyni sıra ilə qaytarın. |
| 28 | Kampaniyalar | Plus | Sınaq | Kampaniya bitəndə köhnə təklif avtomatik yığışsın. |
| 30 | Profilin QR kodu | Plus | Sınaq | Kodu telefonla oxudub doğru biznesi açın. |
| 31 | Vizit kartı | Plus | Sınaq | Qonaq yalnız ümumi kartı alsın. Şəxsi məlumatları sahibkar dəyişsin. |
| 32 | Qiymət soruşmaq | Plus | Sınaq | Seçilən elanın rəqəmli nömrəsi varsa, mesajda görünür. Sorğunu ayrıca nömrə ilə saxlayın və varsa elanla əlaqələndirin. |
| 33 | Geri zəng sifarişi | Plus | Sınaq | Mesajda telefon və Bakı vaxtı göstərilir. Razılığı qeydə alın, sorğunu və vaxtı ayrıca saxlayın. |
| 34 | Müştəri müraciətləri | Plus | Sınaq | Tarixçədən əvvəlki qiymət və geri zəng sorğularını ayrıca açmaq olur. Hər müraciəti ayrıca qaytarın. Statusu, cavabı və bağlanma vaxtını biznes üzrə saxlayın, sahibin icazəsini yoxlayın. |
| 35 | Müştərilər sizə necə müraciət edir? | Plus | Sınaq | Hər əlaqə üsuluna klikləri hesab üzrə toplayın. |
| 36 | Müştəri komandanızı tanısın | Pro | Sınaq | Komanda üzvlərini dəyişin. Şəxsi giriş hüququ ayrıca verilsin. |
| 37 | Müştərilərimiz | Pro | Sınaq | Razılıq verilmiş müştəriləri görülmüş işlə bağlayın. |
| 38 | Tərəfdaşlarımız | Pro | Sınaq | Loqoları, icazələri və keçidləri yoxlayın. |
| 39 | Bloq və xəbərlər | Pro | Sınaq | Yazının doğru biznesə aid olmasını və səhifədən açılmasını yoxlayın. |
| 40 | Qarşıdakı və keçmiş tədbirlər | Pro | Sınaq | Keçmiş və qarşıdakı tədbirləri tarixə görə ayırın. |
| 41 | İş elanları | Pro | Sınaq | Vakansiyanı şirkətin elanından açın, müddəti bitəndə yığışdırın. |
| 43 | Ana səhifədə nə görünsün? | Pro | Sınaq | Önbaxışda seçilmiş görünüş dərcdə də eyni olsun. |
| 44 | Menyunu sıralamaq və bölmələri gizlətmək | Pro | Sınaq | Gizlədilən bölmə qonağa görünməsin. Sıra hesabda saxlanılsın. |
| 45 | Müştəriyə verilən suallar | Pro | Sınaq | Sınaqda üçədək sual vermək olur. Biznesin suallarını saxlayın və cavabları uyğun müraciətə bağlayın. |
| 46 | Sorğuların gedişi və nəticəsi | Pro | Sınaq | Hər müraciəti ayrıca saxlayın. Son mesaj əvvəlki sorğuları əvəz etməsin. |
| 47 | Müştəri siyahısı | Pro | Sınaq | Müştəri siyahısını hesab üzrə birləşdirin. Əlaqə məlumatını yalnız icazəli işçiyə göstərin. |
| 48 | Satış mərhələləri | Pro | Sınaq | Mərhələni, qeydi, məbləği və tarixi saxlayın. Eyni satışı iki dəfə saymayın. |
| 54 | Əməkdaşı dəvət etmək və girişini bağlamaq | Pro | Sınaq | Dəvət linki göndərin. Qəbulu, müddəti, işçi limitini və girişin ləğvini yoxlayın. |
| 55 | Filiallar | Pro | Sınaq | Filialın ayrıca telefonunu və ünvanını saxlayın. Paket həddini yoxlayın. |
| 57 | Neçə ziyarətçi əlaqə düyməsinə basır? | Pro | Sınaq | Hər ziyarətdə ilk əlaqə cəhdini bir dəfə sayın. |
| 65 | Google üçün başlıq və təsvir | Business | Sınaq | Başlıq və təsvir brauzerdə hazırlanır. Serverdə təsdiqlənmiş mətni saxlayın və profilin açıq səhifəsində istifadə edin. Boşdursa, biznesin adını və tanıtımını götürün. |
| 66 | Müştəri hansı reklamdan gəlib? | Business | Sınaq | Reklam linkindən gələn ziyarəti biznes və müraciətlə əlaqələndirin. Təkrar keçidləri ayırın. |
| 67 | Reklama xərclənən hər manat nə qədər satış gətirir? | Business | Sınaq | Reklam xərcini, müraciətləri və satışdan gəliri eyni dövr üzrə hesablayın. Bütün səhifələri nəzərə alın. |
| 70 | Elandakı qiyməti avtomatik yeniləmək | Premium | Sınaq | Sınaqda Excel siyahısını kodla tutuşdurun. Canlı yeniləmə üçün biznesə aid məhsul kodunu qiymət mənbəyi ilə bağlayın. |
| 78 | Kim nəyi görə və dəyişə bilər? | Enterprise | Sınaq | Hər işçinin icazəsini biznes və əməliyyat üzrə yoxlayın. Səlahiyyəti ləğv edilən kimi girişi bağlayın. |

### P1 üzrə sınaq və proqramçıya qalan işlər

[Serverdə görüləcək işlər və qəbul yoxlamaları](biznes-p0-backend.md)

Birlik və TEDU.az səhifələrində «Sınaq · Müraciətlər» → «İdarəetmə» → «Nümunə müraciətlərlə sına» yolunu açın. Enterprise önbaxışında əməkdaşın icazələrini ayrıca dəyişmək olur.

Müraciət sınağı səhifə yenilənəndə sıfırlanır. Profil redaktəsinin yerli qaralaması brauzerdə bərpa olunur. Nümunə dəvət göndərilmir, giriş verilmir, cavab dərc edilmir. Hesabat yalnız açılmış müraciətləri əhatə edir. Satışdan gəlir xalis mənfəət deyil. Real sistem üçün yuxarıdakı 23, 45–48, 54, 66–67 və 78 nömrəli işlər serverdə tamamlanmalıdır.

## P2 — Sifariş və satış imkanlarını artırır (20)

| № | Funksiya | İlk paket | Vəziyyət | Nə etmək lazımdır? |
|---:|---|---|---|---|
| 24 | Sertifikatlar və icazələr | Plus | Sınaq | PDF və etibarlılıq tarixi sınaqdadır. Serverdə faylı yoxlayın və vaxtı bitən sənədi gizlədin. |
| 25 | Nailiyyətlər | Plus | Sınaq | Başlıq, tarix və mənbə üçün önbaxış var. Biznes üzrə saxlanma və dərc lazımdır. |
| 27 | Müştəri üçün sənədlər (PDF) | Plus | Sınaq | Yükləmə, önbaxış və silmə sınaqdadır. Faylın məzmununu, giriş hüququnu və təhlükəsizliyini yoxlayın. |
| 29 | Endirim kodları | Plus | Sınaq | Kod, endirim, istifadə sayı və son gün sınaqdadır. Serverdə limiti sifarişlə birlikdə yeniləyin. |
| 42 | Üç dildə səhifə | Pro | Sınaq | Üç dildə profil mətni və elan başlıqları üçün önbaxış var. Tərcümələri biznes və dil üzrə saxlayın. Tərcümə yoxdursa Azərbaycan dilindəki mətni qaytarın. |
| 49 | İş təqvimi | Pro | Sınaq | Görüşün başlanğıcı, müddəti, fasilələr və xüsusi günlər sınaqda yoxlanır. Serverdə də eyni qaydanı tətbiq edin. |
| 50 | Onlayn qeydiyyat | Pro | Sınaq | Qrup qeydiyyatını müştəri hesabına bağlayın. Təkrar sorğu eyni yeri iki dəfə tutmasın. |
| 51 | Görüş vaxtı seçmək | Pro | Sınaq | Görüş vaxtı sınaqdadır. Paralel sifarişlərdə eyni vaxt yalnız bir dəfə ayrılsın. |
| 52 | Yer ayırmaq | Pro | Sınaq | Qrupda nəfər sayı, masada bütöv masa ayrılır. Ləğvdə yeri qaytarın. |
| 53 | Sifarişləri izləmək | Pro | Sınaq | Sınaq sifarişinin statusu və tarixçəsi var. Hər dəyişiklik üçün sahiblik və səlahiyyəti yoxlayın. |
| 56 | Hesabatı Excel və ya PDF kimi yükləmək | Pro | Sınaq | Brauzer Excel və PDF hazırlayır. Hər ixracda sahibkarın icazəsini yoxlayın və seçilən tarixlər üzrə bütün əməliyyatları qaytarın. |
| 58 | Növbədə üstünlük | Pro | Sınaq + razılaşma | Cavab növbəsini və gözləmə vaxtını işçi heyəti ilə razılaşdırın. |
| 59 | Excel faylından elan əlavə etmək | Business | Sınaq | Excel-də hər sətir yoxlanır. Serverdə kodu, qiyməti, anbar sayını, kateqoriya sahələrini və elan limitini yoxlayın. Təsdiqdən sonra elan yaradın. |
| 60 | Bir neçə məhsulu eyni anda yeniləmək | Business | Sınaq | Say, qiymət və faiz endirimi üçün önbaxış var. Server yalnız sahibkara aid seçilmiş məhsulları yeniləsin. Köhnə məlumatla dəyişiklik etməsin. |
| 61 | Anbarda qalan mal | Business | Sınaq | Anbar sınaqda satışla azalır və geri qaytarmada bərpa olunur. Eyni məhsulu iki alıcı alanda anbarda mənfi qalıq yaranmasın. |
| 62 | Alış səbəti | Business | Sınaq | Səbəti müştəriyə bağlayın. Ödənişdən əvvəl mövcud say və qiyməti serverdə yenidən hesablayın. |
| 63 | Kartla ödəniş | Business | Sınaq | Bank təsdiqi, imtina və tam geri qaytarma sınaqdadır. Ödəniş provayderinin cavabını yoxlayın. Satış və geri qaytarma yalnız bir dəfə hesablansın. Reklam balansına toxunmayın. |
| 64 | Məhsullardan PDF kataloq hazırlamaq | Business | Sınaq | Seçilmiş məhsullardan PDF hazırlanır. Bütün aktiv məhsulları, qiyməti və icazəli şəkilləri verin. Anbarda olmayan məhsulu çıxarın. |
| 68 | Satışları və qaytarılan malları müqayisə etmək | Business | Sınaq | Xidmət, məhsul satışı və geri qaytarma tarix və filial üzrə hesablanır. Serverdə real əməliyyatları və filial kodlarını qoşun. |
| 69 | Axtar.az-da qısa ünvan | Premium | Sınaq | Premium və Enterprise üçün ad avtomatik yoxlanır. Müsbət cavab ünvanı ayırmır. Təsdiq və aktivləşdirmə serverdə olmalıdır. |

### P2 üzrə texniki yoxlama

20 funksiya brauzer sınağına daxildir. 58-ci funksiya üçün dəstək qaydası razılaşdırılmalıdır. [Server işləri və qəbul yoxlamaları](biznes-p0-backend.md) P0 və P1 ilə eyni siyahıdadır.

- İş qrafikində «Bayram və xüsusi iş günləri»ndən tarixə görə istirahət və ya fərqli iş saatı seçin. Təqvimdə iş saatından kənar və fasiləni keçən görüş yaradılmamalıdır.
- «Satışların təhlili» və «Hesabatlar» eyni sınaq əməliyyatlarından istifadə edir. Ödənişdə və yeni vaxt yaradanda filial adı yazılıbsa, hesabata həmin filial üzrə baxmaq olur.
- Premium və Enterprise formasında yalnız adı yazın. Sistem .axtar.az əlavə edir. Tutulmuş ad üçün təkliflərə və xəta zamanı təkrar yoxlamaya baxın. Paketi aşağı salanda xana gizlənir, geri qayıdanda ad yenidən yoxlanır.

### P2 üzrə ilk sınaq

Birlik və TEDU.az profillərində «Sınaq · Biznes alətləri»ni açın. Plus paketində sənədlər və kod yaratmaq, Pro-dan başlayaraq təqvim, qeydiyyat və sifarişlər, Business-dən başlayaraq satışların təhlili görünür.

«Nümunə ilə sına» seçin. Satış təliminə iki nəfər yazın. YENI20 kodu 100 ₼ məbləğini 80 ₼ edir. Sahibkar kimi sifarişi təsdiqləyin və xidməti tamamlayın. Yalnız bundan sonra 80 ₼ hesabata düşür. Başqa sifarişi ləğv edib yerin və kodun istifadə haqqının geri qayıtdığını yoxlayın.

Bu məlumatlar səhifə yenilənənədək həmin brauzerdə qalır. Sınaq zamanı real sifariş, ödəniş, müştəriyə bildiriş və sənədin ictimai dərci yoxdur. Sifariş üçün serverdə yer, endirim limiti və tarixçə bir əməliyyatla saxlanmalıdır.

### P2 üzrə ikinci sınaq

- Pro və daha yuxarı paketlərdə «Səhifənin dili» və «Hesabatlar» bölmələri var. Dil üzrə redaktə yalnız sınaq profilinə aiddir. Azərbaycan dilindəki mətn digər dillərdə boş sahələri doldurur.
- Business və daha yuxarı paketlərdə «Məhsullar və anbar» bölməsindən nümunə məhsullar, qiyməti olan profil elanlarının surəti və ya Excel faylı ilə başlayın. Profildən götürülən məhsulun sayını sahibkar daxil edir. Hazırkı profil elanlarına toxunulmur.
- Excel üçün ilk vərəqdə nümunənin dörd sütununu saxlayın. Hədd 2 MB və 500 sətirdir. Formul qəbul edilmir. Səhv sətri açıb düzəldin. Məhsullar yalnız yerli sınaq siyahısına əlavə edilir.
- Seçilmiş məhsulları birlikdə yeniləyin. PDF kataloqa stokda olan məhsullar və saytın uyğun yerli şəkilləri düşür. Şəkil yoxdursa sıra nömrəsi göstərilir.
- Ödəniş üçün real kart məlumatları daxil edilmir. Sınaq satışının və qaytarmanın tarixlərini, məbləğini və anbar qalığını yoxlayın. Excel və PDF hesabatları səhifədəki sınaq əməliyyatları əsasında hazırlanır.
- Server işləri yuxarıdakı 42, 56, 59–64 sətirlərində göstərilib. Yeni kitabxanalar üçün frontend qovluğunda paketləri yenilənmiş package-lock.json üzrə quraşdırın.

## P3 — Xüsusi ehtiyaclar və genişlənmə (10)

| № | Funksiya | İlk paket | Vəziyyət | Nə etmək lazımdır? |
|---:|---|---|---|---|
| 71 | Hər 100 ziyarətə neçə müraciət düşür? | Premium | Sınaq | Eyni fəaliyyət sahəsi, bölgə və dövr üzrə ziyarətləri və ən azı bir əlaqə cəhdi olan ziyarətləri hesablayın. Yalnız kifayət qədər biznes varsa ümumi nəticəni göstərin. |
| 72 | Elan qiymətlərini müqayisə etmək | Premium | Sınaq | Eyni növ, model, il və vəziyyətdə olan aktiv elanları tutuşdurun. Öz elanını və dublikatları çıxın. Sayı, ən aşağı və ən yüksək qiyməti, medianı qaytarın. |
| 73 | Hesabatı seçdiyiniz vaxtda almaq | Premium | Sınaq | Cədvəli, alıcının təsdiqlənmiş e-poçtunu və hesabatın növünü saxlayın. Bakı vaxtı ilə göndərişi planlayın. Göndərməzdən əvvəl paketi və icazəni yoxlayın. |
| 74 | Səhifəni yaxşılaşdırmaq üçün məsləhət | Premium | Sınaq + razılaşma | Menecerin nə vaxt və hansı suallara cavab verəcəyini müəyyən edin. |
| 75 | Məlumatın nə vaxt göndəriləcəyini seçmək | Enterprise | Sınaq | Sahə uyğunluğunu biznes üzrə saxlayın. Mənbəni, təsdiq statusunu, limitləri və məhsulun kimə aid olduğunu serverdə yoxlayın. Təkrar kod yaratmayın. |
| 76 | Anbar qalığını və müştəri sorğularını ötürmək | Enterprise | Sınaq | Məhsul kodu üzrə anbar qalığını alın. Köhnə məlumat yeni satışı silməsin. Satış, qaytarma və müraciəti sabit hadisə nömrəsi ilə bir dəfə ötürün. Cavabsız ötürmələri təkrar yoxlayın. |
| 77 | Şirkətin rəngləri və loqosu | Enterprise | Sınaq | Profil rəngi qaralamada saxlanır. Təsdiqlənmiş rəngi bizneslə birlikdə serverdən qaytarın. |
| 79 | Xüsusi forma və ya bağlantı işləməyəndə kömək | Enterprise | Sınaq + razılaşma | Sifarişlə yazılan işə kimin cavabdeh olduğunu razılaşdırın. |
| 80 | Müraciətlərinizi eyni menecer izləyir | Enterprise | Sınaq + razılaşma | Şirkətə konkret menecer təyin edin. |
| 81 | İlk cavab və problemin həlli üçün müddət | Enterprise | Sınaq + razılaşma | İlk cavab və problemin həlli üçün ayrı vaxt müəyyən edin. |

### P3 üzrə sınaq və proqramçıya qalan işlər

[P0–P3 üzrə proqramçıya qalan işlər və qəbul yoxlamaları](biznes-p0-backend.md)

P3-də 10 funksiya sınaqdadır. 74, 79, 80 və 81 üçün komandanın xidmət qaydaları da təsdiqlənməlidir.

- «Biznes alətləri» → «Təhlil və dəstək» bölməsində Pro və Business üçün bir, Premium üçün beş, Enterprise üçün yeddi seçim var. Alətlərdəki sınaq məlumatı açıq səhifədə qalır.
- **71, 72.** Sahə üzrə 7 və 30 günlük nümunələri yoxlayın. Qiymət müqayisəsinə yalnız qiymət və ya hər sətirdə bir elan kodu ilə qiymət yazın. Kod veriləndə təkrarlar və səhifəyə yüklənən öz elanları çıxılır. Kodsuz qiymətlərin kimə aid olduğunu müəyyən etmək olmur. Hər iki müqayisədə sınaq həddi 5-dir.
- **73.** Sınaq satışlarına filial yazılıbsa, hesabatı filial üzrə seçin. Həftəlik dövr əvvəlki tam bazar ertəsi–bazar günləridir. Önbaxışı Excel və PDF ilə yükləmək olur. E-poçt göndərilmir.
- **75, 76.** 1 MB və 500 sətrədək JSON nümunəsi ilə məhsul və anbar sütunlarını ayrı seçin. Yeni satışdan sonra köhnə və tarixsiz qalıq qəbul edilmir. Sınaqda ötürmə xətası olan qeydlər növbədə qalır. Kənar sistemə göndəriş yoxdur.
- **77.** Enterprise formasında «Şirkətin üslubu»ndan rəng seçin. Rəng qaralamada qalır. Loqo və örtüyü önbaxışda yoxlayın. Açıq ton seçiləndə yazının rəngi oxunaqlı olmaq üçün tündləşir.
- **74. Biznesin inkişafı üzrə tövsiyələr.** «Bizneslərim» → «İdarə et» bölməsində son 30 Bakı təqvim günü üzrə baxışları və sorğuları yoxlayın. Yalnız tarixli baxışlar hesabata düşür. Cavabsız müraciətlər bütün dövrü əhatə edir. 10 və daha çox baxışı olan, qiymət sorğusu gəlməyən aktiv məhsul və xidmət elanlarından ən çox baxılanı göstərilir. Bu hədd ilkin sınaq üçündür. Telefon zəngi və satış barədə nəticə çıxarılmır.
- **58. Sürətli dəstək.** Eyni sınaq hesabında bir neçə biznesdən müraciət yaradın. Cavab gözləyən sorğular əvvəlcə problemin vacibliyinə, sonra paketə, sonra yaranma vaxtına görə sıralanır. Start və Plus üçün 19-cu funksiya ilə adi dəstək qalır.
- **79, 80, 81. Fərdi menecer və texniki dəstək.** Enterprise-da menecer təyin edin, nasazlıq olan proqramın adını yazın, cavabı və həlli ayrı qeyd edin. İş günləri bazar ertəsindən cüməyədək 09:00–18:00, Bakı vaxtı ilə hesablanır. Bayramlar nəzərə alınmır. Adi sorğu üçün 1 və 8 iş saatı, kritik hal üçün 30 dəqiqə və 4 iş saatı sınaq hədəfidir. Sonradan seçilən saatlar yalnız yeni sorğulara aiddir. Real xidmət müddətləri komanda ilə təsdiqlənməlidir.
- «Bizneslərim»də sınaq profili üzrə saxlanmış məlumat eyni hesabda və brauzerdə qalır. «Biznes alətləri»ndəki önbaxış isə müvəqqətidir.

## P0 üzrə görülən iş və proqramçıya qalanlar

- Elan yerləşdirmək bir yer tutur. VIP və «İrəli çək» yeni elan sayılmır. Endirim adi qiymətə bir dəfə tətbiq edilir. Reklam balansı çatmasa, yalnız fərq ödənilir.
- Business paketində 10 ₼-lik VIP 7,20 ₼ olur. «İrəli çək» üçün 0,50 ₼ sınaq qiymətidir. 28% endirimdən sonra 0,36 ₼ qalır. Sınaqda elan öz siyahısının əvvəlinə keçir. VIP müddəti və elanın bitmə tarixi dəyişmir.
- Proqramçı «İrəli çək» üçün ayrıca tarif və birdəfəlik əməliyyat əlavə etməlidir. Xidmət yalnız aktiv elanda işləməlidir. Dərc tarixini qoruyun, sıralanma vaxtını ayrıca saxlayın. Kateqoriya və son elanlar siyahısını yeniləyin. Hələ yayımlanmamış elanı irəli çəkmək üçün pul tutmayın.
- Server ödənişdən əvvəl sahiblik, paket, tarif, limit və qalıq balansı yoxlamalıdır. Eyni təsdiq təkrar gəlsə, pulu iki dəfə tutmamalıdır. Ödəniş alınmasa, balans və sıralama dəyişməməlidir. Real ödəniş qəbzində tarif, endirim, balans və əlavə ödəniş ayrı görünsün.
- Sınaq 30 günlük elan müddətini saxlayır. Adi və biznes elanlarının real bitmə qaydası serverdə ayrıca yoxlanmalıdır. Təklif edilən pulsuz uzatma hələ aktiv deyil.

## Rəqiblərlə müqayisə

[Tap.az](https://tap.az/pages/paid-services) «İrəli çək» ilə elanı kateqoriyada və son elanlarda yuxarı qaldırır. Təkrar irəlilətmə və müddətin uzadılması qaydaları var. [Lalafo](https://lalafo.az/info/landing-loyalty-system) kateqoriya səviyyəsi, limit və geri qaytarılan məbləğə üstünlük verir. [BirMarket](https://business.birmarket.az/) satıcılar üçün məhsul yerləşdirmə və satış imkanlarını təqdim edir. Son iki saytda eyni şərtlə birdəfəlik irəlilətmə qiyməti təsdiqlənməyib. Sınaq qiyməti bazarda ən aşağı qiymət kimi təqdim edilməməlidir.

## Kodda yoxlama nöqtələri

- Kataloq və qiymətlər — source/features/ownerships/package-catalog.json, package-match.ts, package-pricing.ts
- Səhifə və bölmələr — source/features/ownerships/business-profile.tsx, package-profile.ts, profile-menu.ts, profile-trust-sections.tsx
- Elan və ödəniş sınağı — source/features/account/trial-listings.tsx, source/features/ownerships/trial-ads.ts, trial-membership.ts
- Real xidmətlər — source/features/payments/api.ts, service-dialogs.tsx
