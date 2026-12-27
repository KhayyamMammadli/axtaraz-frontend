# Biznes səhifəsi üzrə proqramçıya təhvil

38 funksiyanın brauzer sınağında hansı nəticəni görmək və serverdə nəyi tamamlamaq lazımdır? Nömrələr [81 funksiyanın iş planına](biznes-paketleri-prioritetler.md) uyğundur.

**İlk iş** biznesin sabit ID-sini, sahibini, səlahiyyətləri, aktiv paketi və təsdiqlənmiş versiyanı serverdən almaqdır. Mövcud API-də hazır olan hissələri əvvəlcə yoxlayın. Eyni işi ikinci dəfə qurmayın. Brauzerdəki sınaq məlumatlarından giriş icazəsi, ödəniş və ya həqiqi statistika üçün istifadə etməyin.

**Sınaq yolu** — biznes paketini seçin, formanın məlumatlarını doldurun, təsdiqi və ödənişi sınayın. «Bizneslərim»də «Səhifəyə bax», «İdarə et» və «Redaktə et» keçidlərini yoxlayın. Bu nümunədə müştəri və sahibkar görünüşləri eyni sınaq hesabındadır. Məlumat yalnız həmin brauzerdə saxlanır. Həqiqi müştəri məlumatı daxil etməyin.

## Profil və əlaqə

| № | Funksiya | Brauzerdə sınaq | Serverdə qalan iş |
|---:|---|---|---|
| 1 | Biznes səhifəsi | Təsdiq və sınaq ödənişindən sonra profil açılır. | Ödənişi və təsdiqi yoxlayıb profili dərc edin. Təkrar sorğu ikinci profil yaratmasın. |
| 2 | Profil linki | Redaktə zamanı link dəyişmir. | Sabit ictimai link verin. Təsdiqlənməmiş versiyanı qonağa qaytarmayın. |
| 3 | Loqo | Yenilənmiş loqo kartda və profildə görünür. | Faylı yoxlayın, saxlayın və köhnə şəklin keşini yeniləyin. |
| 4 | Örtük | Şəkil profildə açılır və böyüdülür. | Orijinalı və müxtəlif ekranlar üçün ölçüləri saxlayın. |
| 5 | Sloqan | Kart, profil və sınaq bizneslərində axtarış yenilənir. | Təsdiqdən sonra kataloq və ümumi axtarış indeksini yeniləyin. |
| 6 | Haqqımızda | Düzəliş yalnız təsdiqdən sonra görünür. | Qaralama ilə açıq versiyanı ayırın. Düzəliş rədd ediləndə əvvəlki məlumat qalsın. |
| 7 | Məhsullar | Aktiv sınaq məhsulunu qiymətlə açmaq olur. | Sahiblik, qiymət, dərc statusu və bitmə vaxtını yoxlayın. |
| 8 | Xidmət elanları | Xidmət yerləşdirilir və profil daxilində tapılır. | Elanın növünü biznesə və ümumi axtarışa bağlayın. |
| 10 | Ünvan | Ünvan və xəritə açılır. | Şəhər, qəsəbə, ünvan və koordinatları birlikdə saxlayın, ziddiyyəti yoxlayın. |
| 11 | İş qrafiki | Açıq və bağlı vaxtlar Bakı vaxtına görə göstərilir. | Həftəlik qrafiki, istisna günləri və saat qurşağını saxlayın. |
| 12 | Sosial şəbəkələr | Doldurulmuş düzgün formatlı keçidlər açılır. | Platformanı və ünvanı yoxlayın, yalnız icazəli hesabları qaytarın. |
| 13 | Telefon | Nömrəni açmaq və zəngə klik ayrıca sayılır. | Nömrəni yalnız sorğudan sonra verin. İki hadisəni ayrıca saxlayın. Klik danışığı təsdiqləmir. |
| 14 | WhatsApp | Mesaj seçimi biznesin WhatsApp nömrəsinə yönəldir. | Təsdiqlənmiş nömrəni qaytarın. Keçidi göndərilmiş mesaj kimi saymayın. |
| 15 | Daxili mesaj | Elan seçmədən biznesə sınaq müraciəti düşür. | Söhbəti biznes ID-si ilə yaradın. Mesajı yalnız iştirakçılara göstərin və bildiriş göndərin. |
| 16 | İzlə və paylaş | İzləmə yeniləmədən sonra qalır. Paylaşım profilə yönəlir. | Hesaba bağlı izləmə və ləğv sorğularını təkrarsız saxlayın. İctimai linki qaytarın. |
| 17 | Baxışlar | Profil və elanların cəmi, sahibkar üçün bölgü görünür. | Təkrar baxışları süzün. Sahibkarın öz baxışlarını çıxın. Bölgünü yalnız icazəli şəxsə verin. |
| 19 | Dəstək | Müraciətin nömrəsi və sınaq cavabı izlənir. | Dəstək sorğusunu biznesin satış mesajlarından ayırın. Cavabı real dəstək əməkdaşı versin. |

## Məzmun, rəylər və müraciətlər

| № | Funksiya | Brauzerdə sınaq | Serverdə qalan iş |
|---:|---|---|---|
| 20 | Portfolio | İş nümunəsinin mətni və qalereya şəkli saxlanır. | Layihə və şəkil ID-lərini bizneslə bağlayın. |
| 21 | Şəkil və video | Şəkillər və video keçidləri öz siyahılarında sıralanır. | Faylları, icazəli video linklərini və sıranı saxlayın. |
| 22 | Rəylər | Giriş tələb olunur. İkinci qiymət əvvəlkini yeniləyir. | Hesab və biznes üzrə tək rəy, sahibin özünə rəy yaza bilməməsi, moderasiya və ortalama bal. |
| 26 | Suallar | Sıra və açılan cavablar saxlanır. | Təsdiqlənmiş sualları sıra ilə qaytarın. |
| 28 | Kampaniya | Vaxtı bitən təklif müştəri görünüşündən çıxır. | Server vaxtına görə bitirin və axtarışdan çıxarın. |
| 30 | QR kod | Kod yerli profil linkini daşıyır. | Başqa cihazdan açılan sabit ictimai URL verin. |
| 31 | Vizit kartı | Ümumi kart və sahibkar üçün fərdiləşdirmə ayrıdır. | Səlahiyyətləri və fərdi kartın ləğvini serverdə yoxlayın. |
| 32 | Qiymət sorğusu | Ümumi və ya elanla bağlı sorğu qeydə alınır. | Sorğunu biznes ID-si, müştəri və varsa elan ID-si ilə saxlayın. |
| 33 | Geri zəng | Telefon, gələcək vaxt və razılıq yoxlanır. | Vaxtı, razılığın tarixini və icraçını saxlayın. Telefonu qoruyun. |
| 34 | Müraciətlər | Cavab yazmaq, bağlamaq və vəziyyətə görə süzmək olur. | Cavab tarixçəsini, icazələri və bağlanma vaxtını saxlayın. Müştəri yalnız öz sorğularını görsün. |
| 36 | Komanda | Ad, vəzifə və təqdimat düzəldilir. | İşçi profilini hesab səlahiyyətindən ayırın. |
| 37 | Müştərilər | Razılıqla layihəyə bağlı müştəri göstərilir. | Müştəri, layihə və razılıq əlaqəsini saxlayın. Razılıq ləğv olunanda adı gizlədin. |
| 38 | Tərəfdaşlar | Razılıq, loqo və sayt keçidi yoxlanır. | Tərəfdaşlıq icazəsini, şəkli və ünvanı təsdiqləyin. |
| 39 | Bloqlar | Biznesə aid yazı profildən açılır. | Yazını müəllif və bizneslə bağlayın. Ümumi bloqlara və axtarışa yalnız təsdiqlənmiş yazını verin. |
| 40 | Tədbirlər | Tədbirlər Bakı vaxtına görə ayrılır. | Başlama və bitmə vaxtı ilə saxlayın, hər iki siyahını tarixlə qaytarın. |
| 41 | Vakansiyalar | Maaşlı iş elanı açılır, 30 gün sonra gizlənir. | İş elanını şirkət və iş kateqoriyası ilə bağlayın, limiti bir dəfə azaldın. |
| 43 | Vitrin | Ana səhifənin sırası və görünən hissələri seçilir. | Vitrin parametrlərini menyudan ayrı saxlayın. |
| 44 | Menyu | Bölmələr gizlədilir və sıralanır. | Bölmə ID-lərini, sıranı və paket icazəsini serverdə yoxlayın. |
| 55 | Filiallar | Filialın telefonu, ünvanı, saatları və say həddi yoxlanır. | Filiala sabit ID verin. Paket kiçiləndə artıq filialları silmədən gizlədin. |
| 65 | Google üçün mətn | Səhifə başlığı və təsvir brauzerdə dəyişir. | Açıq profilin ilkin HTML-ində təsdiqlənmiş başlıq və təsviri verin. Sınaq səhifəsi indekslənməsin. |
| 70 | Qiymət yeniləmə | Excel-də məhsulun kodu və adı uyğun gələndə sınaq elanı yenilənir. | Mağaza proqramını səlahiyyətli bağlantı ilə qoşun. Yenilənməni məhsul kodu və versiya ilə yoxlayın. İdxal tarixçəsini saxlayın. |

## Təhvil zamanı yoxlama

1. Müxtəlif cihazlarda iki ayrı hesabla eyni biznesi açın. Sahibkarın dəyişiklikləri yalnız təsdiqdən sonra müştəriyə çatmalıdır.
2. Müştəri qiymət soruşsun. Yalnız aidiyyəti biznes cavab versin. Başqa biznes və müştəri həmin yazışmanı görməsin.
3. Paket bitəndə və aşağı paketə keçəndə limitləri, aktiv elanları və gizlənən bölmələri yoxlayın.
4. QR kodu başqa telefondan oxudun. Eyni biznes açılsın. Sınaq ünvanını ictimai link kimi paylaşmayın.
