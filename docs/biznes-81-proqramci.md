# Biznes paketləri · proqramçı üçün yoxlama siyahısı

81 funksiya brauzerdə yoxlanıb. Aşağıdakı bəndlər real hesabla işləmək üçün qəbul şərtləridir. Mövcud API-ni əvvəl sınaq mühitində yoxlayın, çatışmayan hissəni tamamlayın. Bir API bir neçə bəndi bağlaya bilər.

## Əvvəl bunları yoxlayın

1. Biznes sahibini və əməkdaşın icazələrini serverdə yoxlayın. Digər biznesin məlumatı görünməsin.
2. Paketin təsdiqini, ödənişi, elan limitini və reklam balansını serverdə saxlayın. Eyni sorğu təkrarlananda pul və limit ikinci dəfə çıxılmasın.
3. QR kod üçün davamlı açıq profil linki yaradın. Başqa telefonda hesab açmadan skan edib eyni biznesə keçidi yoxlayın (№30).
4. İki fərqli hesabla yoxlayın. Müştərinin əməliyyatı sahibkarın kabinetində görünsün. Başqa cihazdan daxil olanda nəticə itməsin.
5. Real bank, mesaj, hesabat və anbar bağlantılarını sınaq məlumatlarından ayırın. Xətadan sonra təkrar göndəriş iki əməliyyat yaratmasın.

## Biznes qaralamaları və məlumatların qorunması

- Qaralamalar hazırda yalnız həmin brauzerdə saxlanır. Başqa cihazdan davam etmək üçün hər qaralamanı sahibinin hesabına bağlayın. Qaralama kodu təkbaşına icazə verməməlidir.
- Bir istifadəçi iki biznes hazırladıqda adlar, şəkillər və paket müddətləri ayrı qalsın. İki cihazdan redaktə zamanı köhnə versiya son dəyişiklikləri silməsin.
- Müraciətə cavab və bağlanma statusunu yalnız səlahiyyətli hesab dəyişə bilsin. Geri zəng vaxtını, razılığı və idxal fayllarını serverdə də yoxlayın.
- Qonaq rejimində eyni brauzerdən istifadə edənlər yerli qaralamaları görə bilirlər. Ortaq cihazlarda məxfi məlumatların saxlanma müddətini və silinmə qaydasını buraxılışdan əvvəl müəyyən edin.

## Komandanın qərarı lazım olan 5 funksiya

- №58 və 81 · Dəstək növbəsi, iş saatları, ilk cavab və həll müddəti.
- №74 · Sahibkara verilən məsləhətləri kim yoxlayacaq və nə vaxt cavab verəcək.
- №79 və 80 · Xüsusi bağlantı və forma problemlərinə hansı menecer cavabdehdir, onu kim əvəzləyir.

[Hər funksiyanın brauzerdəki nəticəsi](biznes-81-canli-audit.html) · [P0 üzrə texniki qeydlər](biznes-p0-backend.md) · [İnteqrasiya qeydləri](biznes-38-backend.md)

## P0 · Aktivləşdirmə, ödəniş və profil (18)

| № | Funksiya | Serverdə nə yoxlanmalıdır? |
|---|---|---|
| 1 | Biznes səhifəsi | Biznesi təsdiqdən və ödənişdən sonra aktivləşdirin. |
| 2 | Biznes səhifənizin linki | Dəyişməz ünvanı yalnız təsdiqlənmiş profilə bağlayın. |
| 3 | Loqo | Şəkli saxlayın və köhnə kart keşini yeniləyin. |
| 4 | Örtük şəkli | Mobil və geniş ekran üçün şəkil ölçülərini hazırlayın. |
| 5 | Qısa tanıtım cümləsi | Sloqanı kart və axtarış indeksində birlikdə yeniləyin. |
| 6 | Haqqımızda | Təsdiq olunan mətn versiyasını dərc edin. |
| 7 | Məhsullar | Yalnız aktiv məhsulları cari qiymətlə qaytarın. |
| 8 | Xidmətlər | Aktiv xidməti ümumi axtarışda biznesə bağlayın. |
| 9 | Elan yerləşdirmək | Təkrar sorğuda eyni elan üçün limiti yenidən azaltmayın. |
| 10 | Ünvan və xəritə | Ünvanı və dəqiq koordinatları birlikdə saxlayın. |
| 11 | İş saatları | İş saatlarını və bağlı günləri Bakı vaxtı ilə qaytarın. |
| 12 | Sosial şəbəkələr | İcazəli şəbəkə ünvanlarını yoxlayın, boş sahələri çıxarın. |
| 13 | Telefon nömrəsi | Nömrənin açılmasını və zəng klikini ayrı sayın. |
| 14 | WhatsApp-da yazmaq | Biznesin seçdiyi aktiv WhatsApp nömrəsini qaytarın. |
| 15 | Axtar.az-da yazmaq | Mesajı düzgün biznesə və müştəriyə bağlayın. |
| 17 | Baxış sayı | Baxışları ziyarət üzrə təkrarsız toplayın, bölgünü sahibkara göstərin. |
| 18 | Reklamı idarə etmək | Tarifi və endirimi serverdə hesablayın, yalnız çatışmayan məbləği tutun. |
| 19 | Problemi bildirmək və cavabı izləmək | Problemi dəstəyə yönəldin, cavabı eyni müraciətdə saxlayın. |

## P1 · Gündəlik idarəetmə (33)

| № | Funksiya | Serverdə nə yoxlanmalıdır? |
|---|---|---|
| 16 | İzləmək və paylaşmaq | İzləməni hesabda saxlayın və ümumi keçid verin. |
| 20 | Gördüyümüz işlər | Şəkli layihəyə sabit identifikatorla bağlayın. |
| 21 | Şəkillər və videolar | Şəkil və video sırasını biznes üzrə saxlayın. |
| 22 | Rəylər və ulduzlar | Hər hesab üçün biznesə bir rəy qaydasını tətbiq edin. |
| 23 | Rəyə cavab vermək | Cavab vermək hüququnu yoxlayın, təsdiqlənmiş rəyə aid cavabı saxlayın. |
| 26 | Tez-tez verilən suallar | Təsdiqlənmiş sual və cavabları verilən sıra ilə saxlayın. |
| 28 | Kampaniyalar | Kampaniyanı bitmə vaxtına görə avtomatik gizlədin. |
| 30 | Profilin QR kodu | QR kod üçün açıq və sabit profil ünvanı verin. |
| 31 | Vizit kartı | Fərdi kart səlahiyyətini və şəxsi telefon razılığını yoxlayın. |
| 32 | Qiymət soruşmaq | Sorğuya nömrə verin və seçilmiş elana bağlayın. |
| 33 | Geri zəng sifarişi | Razılığı, telefonu və zəng vaxtını sorğu ilə saxlayın. |
| 34 | Müştəri müraciətləri | Hər sorğunu, cavabını və bağlanma vaxtını ayrıca saxlayın. Sahibin hüquqlarını yoxlayın. |
| 35 | Müştərilər sizə necə müraciət edir? | Klikləri biznes və əlaqə üsulu üzrə toplayın. |
| 36 | Müştəri komandanızı tanısın | Komanda məlumatlarını razılıqla saxlayın. Hesaba giriş hüququnu ayrıca idarə edin. |
| 37 | Müştərilərimiz | Müştərinin icazəsini yoxlayın və onu uyğun layihəyə bağlayın. |
| 38 | Tərəfdaşlarımız | Loqo, keçid və nümayiş razılığını yoxlayın. |
| 39 | Bloq və xəbərlər | Yazının biznesə aidliyini və dərc statusunu yoxlayın. |
| 40 | Qarşıdakı və keçmiş tədbirlər | Tədbirləri Bakı vaxtı ilə bitmə tarixinə görə ayırın. |
| 41 | İş elanları | Aktiv vakansiyaları biznesə bağlayın və vaxtı bitənləri siyahıdan çıxarın. |
| 43 | Ana səhifədə nə görünsün? | Vitrin seçimini hesabda saxlayıb açıq səhifəyə tətbiq edin. |
| 44 | Menyunu sıralamaq və bölmələri gizlətmək | Sıra və görünüşü hesabda saxlayın, gizli bölmələri qonağa göstərməyin. |
| 45 | Müştəriyə verilən suallar | Sualları biznes üzrə, cavabları müraciət üzrə saxlayın. |
| 46 | Sorğuların gedişi və nəticəsi | Müraciətlərin status tarixçəsini bir-birindən asılı olmadan saxlayın. |
| 47 | Müştəri siyahısı | Müştəriləri hesab üzrə birləşdirin, əlaqə məlumatlarını yalnız icazəli əməkdaşa açın. |
| 48 | Satış mərhələləri | Mərhələ, tarix, məbləğ və qeydi saxlayın. Satışı təkrar saymayın. |
| 54 | Əməkdaşı dəvət etmək və girişini bağlamaq | Dəvət, qəbul, limit, müddət və girişi ləğv etmə əməliyyatlarını serverdə yoxlayın. |
| 55 | Filiallar | Filialın ünvanını və telefonunu saxlayın, paket limitini yoxlayın. |
| 57 | Neçə ziyarətçi əlaqə düyməsinə basır? | Hər ziyarətdə ilk əlaqə cəhdini biznes üzrə bir dəfə qeydə alın. |
| 65 | Google üçün başlıq və təsvir | Təsdiqlənmiş mətni serverdə səhifənin başlığına və meta təsvirinə tətbiq edin. |
| 66 | Müştəri hansı reklamdan gəlib? | Reklam keçidini biznes və sorğu ilə bağlayın, təkrarları ayırın. |
| 67 | Reklama xərclənən hər manat nə qədər satış gətirir? | Eyni dövrün xərclərini və satışlarını bütün sorğu səhifələri üzrə birləşdirin. |
| 70 | Elandakı qiyməti avtomatik yeniləmək | Məhsul kodunu biznesin qiymət mənbəyinə bağlayın və elan qiymətini avtomatik yeniləyin. |
| 78 | Kim nəyi görə və dəyişə bilər? | Hər əməliyyat üçün biznes və əməkdaş hüquqlarını yoxlayın. Ləğv dərhal qüvvəyə minsin. |

## P2 · Sifariş və satış (20)

| № | Funksiya | Serverdə nə yoxlanmalıdır? |
|---|---|---|
| 24 | Sertifikatlar və icazələr | Sertifikat faylını və verən qurumu yoxlayın. Müddəti bitmiş sənədi ictimai siyahıdan çıxarın. |
| 25 | Nailiyyətlər | Nailiyyəti biznes üzrə saxlayın və sahibkarın təsdiqi ilə dərc edin. |
| 27 | Müştəri üçün sənədlər (PDF) | PDF məzmununu, ölçüsünü və giriş hüquqlarını yoxlayın. Faylı təhlükəsiz saxlayın. |
| 29 | Endirim kodları | Kodun müddətini yoxlayın və istifadə sayını sifarişlə eyni əməliyyatda yeniləyin. |
| 42 | Üç dildə səhifə | Profil və elan tərcümələrini biznes və dil üzrə saxlayın. Boş sahələrdə Azərbaycan dilindəki mətni qaytarın. |
| 49 | İş təqvimi | İş saatlarını, fasilələri, istisna günləri və vaxt toqquşmasını serverdə də yoxlayın. |
| 50 | Onlayn qeydiyyat | Qeydiyyatı müştəri hesabına bağlayın. Təkrar sorğu əlavə yer tutmasın. |
| 51 | Görüş vaxtı seçmək | Eyni vaxt üçün paralel sifarişlərdən yalnız birini qəbul edin. |
| 52 | Yer ayırmaq | Qrup üçün nəfər sayını, masa üçün bütöv masanı ayırın və ləğvdə geri açın. |
| 53 | Sifarişləri izləmək | Hər status dəyişikliyində səlahiyyəti yoxlayıb tarixçəni saxlayın. |
| 56 | Hesabatı Excel və ya PDF kimi yükləmək | İxrac icazəsini yoxlayın və seçilən tarixlərdəki bütün əməliyyatları qaytarın. |
| 58 | Növbədə üstünlük | Bütün bizneslər üzrə növbə qurun. Əvvəl problemin vacibliyini, sonra paketi və gözləmə vaxtını nəzərə alın. |
| 59 | Excel faylından elan əlavə etmək | Məhsul kodunu, qiyməti, sayı, kateqoriyanı və elan limitini yoxlayıb təsdiqlənmiş elanları yaradın. |
| 60 | Bir neçə məhsulu eyni anda yeniləmək | Seçilmiş məhsulların sahibini və son dəyişiklik vaxtını yoxlayıb yeniləyin. |
| 61 | Anbarda qalan mal | Satış və qaytarmada qalığı eyni əməliyyat daxilində yeniləyin, mənfi qalığa yol verməyin. |
| 62 | Alış səbəti | Səbəti müştəriyə bağlayın. Ödənişdən qabaq cari qiyməti və qalığı yenidən yoxlayın. |
| 63 | Kartla ödəniş | Bank təsdiqini yoxlayın. Ödəniş və qaytarmanı yalnız bir dəfə qeydə alın, reklam balansını dəyişməyin. |
| 64 | Məhsullardan PDF kataloq hazırlamaq | Aktiv və anbarda olan məhsulları cari qiymətləri və istifadəsinə icazə verilmiş şəkillərlə qaytarın. |
| 68 | Satışları və qaytarılan malları müqayisə etmək | Əməliyyatları tarixə və filial koduna görə qaytarın. Qaytarmanı baş verdiyi gündə nəzərə alın. |
| 69 | Axtar.az-da qısa ünvan | Təsdiq zamanı adı yenidən yoxlayın və yalnız bir biznesə ayırın. Premium və Enterprise üçün ünvanı aktivləşdirin. |

## P3 · Bağlantılar, müqayisə və dəstək (10)

| № | Funksiya | Serverdə nə yoxlanmalıdır? |
|---|---|---|
| 71 | Hər 100 ziyarətə neçə müraciət düşür? | Dövr, şəhər və fəaliyyət sahəsinə görə ən azı beş başqa biznesin ümumi nəticəsini qaytarın. Adları gizli saxlayın. |
| 72 | Elan qiymətlərini müqayisə etmək | Eyni model və vəziyyətdə olan aktiv elanları tapın. Şəxsin öz elanlarını və təkrarları çıxarın. |
| 73 | Hesabatı seçdiyiniz vaxtda almaq | Cədvəli biznes üzrə saxlayın. Bakı vaxtı ilə hesabatı yaradın, göndərin və eyni dövrün təkrar göndərilməsini önləyin. |
| 74 | Səhifə və elanlar üzrə tövsiyələr | Tarixli baxışları və qiymət sorğularını elan üzrə hesablayın. Telefon kliklərini satış kimi saymayın. |
| 75 | Məlumatın nə vaxt göndəriləcəyini seçmək | Təsdiq qaydasını biznes üzrə saxlayın. Mənbəni və dəyişiklik vaxtını yoxlayın, təkrar idxala yol verməyin. |
| 76 | Anbar qalığını və müştəri sorğularını ötürmək | Anbar və müştəri proqramına həqiqi bağlantı yaradın. Xətadan sonra yalnız çatmayan məlumatları yenidən göndərin. |
| 77 | Şirkətin rəngləri və loqosu | Təsdiqlənmiş rəng və loqonu biznes üzrə saxlayın. Paketə görə tətbiq edin və oxunaqlığı yoxlayın. |
| 79 | Forma və proqram bağlantılarına dəstək | Müraciəti həmin biznesin sifarişinə və məsul texniki qrupa bağlayın. |
| 80 | Biznesinizə məsul menecer | Meneceri yalnız səlahiyyətli şəxs təyin etsin. Əvəzetmə zamanı açıq işlər və tarixçə saxlanılsın. |
| 81 | İlk cavab və həll vaxtı | İş saatlarını, bayramları və gecikmə bildirişlərini təsdiqləyin. Müddətləri server vaxtı ilə ayrıca hesablayın. |
