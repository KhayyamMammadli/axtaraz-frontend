# Elan yerləşdirmə və axtarış · Təkrar yoxlama

## Lokal vusal versiyasında dəyişənlər

- 28 kateqoriya üzrə 139 elan forması eyni ünvan bölməsindən istifadə edir. Şəhər və küçə bir dəfə daxil edilir. Xəritə istəyə görə açılır. Mobil nömrə satışında əlavə ünvan məlumatı yığcam saxlanır.
- Ölkədaxili əmlak, xidmətlər, vakansiyalar və digər uyğun bölmələrdə şəhərə görə əlavə seçimlər çıxır. Bakıda rayon seçimi qəsəbə siyahısını daraldır. Şəhər dəyişəndə əvvəlki ünvan və xəritə nöqtəsi silinir. Köhnə elanın ayrı ərazi və küçə məlumatları redaktədə saxlanır.
- Noutbuk və digər elektronika, şin və disklər, toy geyimi və aksesuarları, ofis ləvazimatı, məişət texnikası, tibbi mallar və heyvanlar üçün formadakı seçimlər axtarışa uyğunlaşdırıldı. Təqvim məlumatı olmayan xidmət üçün boş vaxt filtri göstərilmir.

## Proqramçıya qalan işlər

1. Rayon, qəsəbə və nişangah üçün ayrıca kodlar verin. Eyni kodlar elanın yaradılması, redaktəsi, oxunması və axtarışında işləsin. Şəhər siyahısında Abşeron, Babək, Kəngərli və Sədərək ayrıca yoxdur. İndi Abşeron üzrə seçimlər Xırdalan kodu və ünvan mətni ilə işləyir. Digər üç rayon üçün saxta kod əlavə edilməyib.
2. Aşağıdakı cədvəldə təsvirə yazılan xüsusiyyətləri müvafiq kateqoriyalara ayrıca sahə kimi əlavə edin və axtarışda indeksləyin. Hazırda 200 simvolluq təsvirə sığmayan məlumatı bu üsulla saxlamaq olmur.
3. Xidmətlərdə boş tarix və saat üçün real təqvimi qoşun. Mənzil və həyət evi satılarkən kirayə müddətini tələb etməyin.
4. Test hesabı ilə elan yaradın, redaktə edin və filtrdən tapın. Şəhəri dəyişəndə əvvəlki metro və koordinatların serverdə də silindiyini yoxlayın.

## Yoxlamanın hüdudu

Canlı kataloqun forma cavabları ilə 139 formada üç elan növü üzrə 417 göndəriş strukturu hazırlandı. 1 334 siyahı seçimi, 340 işarələmə halı və 84 digər giriş göndərişdən redaktəyə qaytarılaraq lokal yoxlandı. 1 798 əlavə xüsusiyyət nümunəsi mətnə yazıldıqdan sonra uyğun axtarış şərtini ödədi. SIM formatı iki bölmədə ayrıca 44 nömrəli sahədədir. Bu sınaqlarda serverə elan göndərilmədi.

## İlkin müşahidə · dəyişikliklərdən əvvəl

Canlı saytda və lokal versiyada 139 formanın API cavablarında sahələr və seçimlər eyni idi. Formanın özündə fərq var. Brauzerdə hər iki versiyada “Daşınmaz əmlak → Mənzillər → Bakı → Satılır” yolu sınaqdan keçirildi.

| Sahə | Canlı Axtar.az | Əvvəlki lokal vusal |
| --- | --- | --- |
| Bakı seçiləndə | Metro | Metro, rayon, nişangah |
| Rayon seçiləndə | Rayon seçimi yoxdur | Sabunçu seçiləndən sonra Bakıxanov qəsəbəsini seçmək olur |
| Yerləşmə yeri | Məcburi sərbəst mətn | Rayon seçiləndən sonra əlavə mətn istəyə bağlıdır. Rayon və qəsəbə eyni sahəyə yazılır |
| Ünvan və xəritə | Ayrı, istəyə bağlı | Ayrı, istəyə bağlı |
| Satışda kirayə müddəti | Məcburi görünür | Gizlənir, göndərişdən çıxarılır |

## Yenilənmiş kateqoriya cədvəlləri

Canlı kataloqda 28 əsas kateqoriya, 138 alt kateqoriya və 139 elan forması var. “İdman və əyləncə” birbaşa seçilir. Qalan 27 əsas kateqoriyada elan alt bölmədə yerləşdirilir. Hər bölmənin nömrəsi API-dəki kateqoriya kodudur.

**Oxunuş qaydası**

- Birinci məlumat sütunu formaya gələn xüsusi sahələri göstərir. Standart başlıq, qiymət, satıcı, şəhər, Bakı metrosu, ünvan və şəkillər ayrıca təkrarlanmır.
- İkinci sütun təsvirə əlavə edilə bilən açıq məlumatlardır. Bəzi seçimlər yalnız uyğun əməliyyat və ya məhsul seçiləndə çıxır. Təsvir ümumilikdə 200 simvoldur.
- Son sütunda ayrıca sahə tələb edən digər filtrlər, mətndən oxunan və ya hesablana bilən xüsusiyyətlər var. “—” yalnız bu müqayisədə əlavə fərq tapılmadığını bildirir.
- Əmlakda rayon, qəsəbə və nişangah hazırda mətn kimi yerləşmə və ya ünvan sahəsinə yazılır. Elan növü formanın əvvəlində seçilir. Mərtəbə mövqeyi, nömrə hissələri və mükafat statusu mövcud məlumatdan hesablana bilər.
- Mənbələr canlı kataloq, elan yerləşdirmə siyahısı, kateqoriya formalarının cavabları və tətbiqin filtr qaydalarıdır. Axtarış nəticələrindən asılı olaraq dəyişən seçimlərin hamısının serverdə saxlanması yoxlanılmayıb. Heç bir elan dərc edilməyib.

## Xidmətlər (4)

Ümumi axtarışda xüsusi filtrlər — —

| Elan bölməsi | Formadakı xüsusi sahələr | Təsvirə əlavə oluna bilənlər | Ayrıca yoxlanmalı filtrlər |
|---|---|---|---|
| Təlim, hazırlıq kursları (94) | Xüsusi sahə gəlmir | Kursun istiqaməti · Dərsin formatı · Dərsin keçirilməsi | Boş tarix və saat |
| Ümumi (32) | Vəziyyət (8) · Çatdırılma (9) | — | Boş tarix və saat |
| Biznes üçün avadanlıq (85) | Avadanlıq kateqoriyası (84) · Avadanlıq növü (85) · Vəziyyət (8) · Çatdırılma (9) | Mövzu · Avadanlığın təyinatı · Biznes proqramı · Çatdırılma haqqı · Təhvil üsulu | Boş tarix və saat |
| Təhlükəsizlik sistemləri (86) | Məhsul kateqoriyası (86) · Məhsul növü (87) | Quraşdırma · Zəmanət · Görüntünün saxlanması · Çatdırılma haqqı · Təhvil üsulu | Boş tarix və saat |
| Təmir və tikinti (87) | Xidmətin növü (88) | Təmirin miqyası | Boş tarix və saat |
| Texnika təmiri (88) | Xidmətin növü (89) | Təmir olunan cihaz · Ünvana gəlir · Zəmanət | Boş tarix və saat |
| Nəqliyyat vasitələrinin icarəsi (89) | İcarə növü (90) | İcarə müddəti · Depozit | Boş tarix və saat |
| Avadanlığın icarəsi (90) | Xüsusi sahə gəlmir | Avadanlıq növü · İcarə müddəti | Boş tarix və saat |
| Reklam, dizayn və poliqrafiya (91) | Xüsusi sahə gəlmir | Xidmətin növü | Boş tarix və saat |
| IT, internet, telekom (92) | Xüsusi sahə gəlmir | Xidmətin növü | Boş tarix və saat |
| Mebel yığılması və təmiri (95) | Xüsusi sahə gəlmir | Xidmətin növü · Ünvana gəlir | Boş tarix və saat |
| Təmizlik (97) | Xüsusi sahə gəlmir | Təmizliyin növü | Boş tarix və saat |
| Foto və video çəkiliş xidmətləri (102) | Xüsusi sahə gəlmir | Çəkiliş növü | Boş tarix və saat |
| Hüquq xidmətləri (106) | Xüsusi sahə gəlmir | Hüquqi xidmətin növü | Boş tarix və saat |
| Tərcümə (107) | Xüsusi sahə gəlmir | Tərcümənin növü · Təsdiq | Boş tarix və saat |
| Heyvanlara qulluq (109) | Xidmətin növü (93) | — | Boş tarix və saat |
| Logistika (93) | Xidmətin növü (91) | — | Boş tarix və saat |
| Avtoservis və diaqnostika (96) | Xidmətin növü (92) | — | Boş tarix və saat |
| Avadanlıqların quraşdırılması (98) | Xüsusi sahə gəlmir | Avadanlıq növü · Zəmanət | Boş tarix və saat |
| Mühasibat xidmətləri (99) | Xüsusi sahə gəlmir | Xidmətin növü · Xidmət forması | Boş tarix və saat |
| Musiqi, əyləncə və tədbirlər (100) | Xüsusi sahə gəlmir | Xidmətin növü · Tədbir | Boş tarix və saat |
| Qidalanma, keyterinq (101) | Xüsusi sahə gəlmir | Xidmətin növü · Çatdırılma | Boş tarix və saat |
| Gözəllik, sağlamlıq (103) | Xüsusi sahə gəlmir | Xidmətin növü · Ünvana gəlir | Boş tarix və saat |
| Dayələr, baxıcılar (104) | Xüsusi sahə gəlmir | Qulluq növü · İş rejimi | Boş tarix və saat |
| Tibbi xidmətlər (105) | Xüsusi sahə gəlmir | Xidmətin növü · Ünvana gəlir | Boş tarix və saat |
| Sığorta xidmətləri (108) | Xüsusi sahə gəlmir | Sığorta növü · Sığorta forması · Xidmət forması | Boş tarix və saat |
| Digər (110) | Xüsusi sahə gəlmir | Xidmətin növü · Mövzu · Sifarişin növü | Boş tarix və saat |

## Elektronika (2)

Ümumi axtarışda xüsusi filtrlər — Çatdırılma · Mövzu · Telefon aksesuarı · Telefon detalı · Çatdırılma haqqı · Təhvil üsulu

| Elan bölməsi | Formadakı xüsusi sahələr | Təsvirə əlavə oluna bilənlər | Ayrıca yoxlanmalı filtrlər |
|---|---|---|---|
| Telefonlar (65) | Marka (41) · Model (13) · Rəng (42) · Yaddaş (43) · Sim-kart (44) · Vəziyyət (8) · Çatdırılma (9) | RAM · Funksiyalar · Batareya tutumu · Əməliyyat sistemi · Mobil şəbəkə · Ekran diaqonalı · Kamera · Port · Ekran texnologiyası · Qətnamə · Yenilənmə tezliyi · Suya davamlılıq · Çatdırılma haqqı · Təhvil üsulu | — |
| Noutbuklar və netbuklar (69) | Marka (50) · Vəziyyət (8) · Çatdırılma (9) | Yaddaş · RAM · Prosessor · Prosessor kodu · Videokart · Ekran ölçüsü · Port · Ekran texnologiyası · Qətnamə · Yenilənmə tezliyi · Noutbuk növü · Təyinat · Əməliyyat sistemi · Yaddaş qurğusu · RAM növü · Prosessor nüvələri · Çatdırılma haqqı · Təhvil üsulu | — |
| Ümumi (30) | Vəziyyət (8) · Çatdırılma (9) | Mövzu · Telefon aksesuarı · Telefon detalı · Çatdırılma haqqı · Təhvil üsulu | — |
| Oyunlar, pultlar və proqramlar (70) | Məhsul kateqoriyası (51) · Məhsul növü (46) · Yaddaş (52) · Çatdırılma (9) | Platforma · Qətnamə · Simsiz bağlantı · Kadr tezliyi · Disk oxuyucu · Konsolun növü · Çatdırılma haqqı · Təhvil üsulu | — |
| Televizorlar və aksesuarlar (72) | Məhsul kateqoriyası (55) · Marka (35) · Ekran növü (56) · Ekran icazəsi (57) · Diaqonal (58) · Smart? (59) · Vəziyyət (8) · Çatdırılma (9) | Yenilənmə tezliyi · Ekran imkanları · Səs gücü · Simsiz bağlantı · HDMI portları · TV sistemi · Çatdırılma haqqı · Təhvil üsulu | — |
| Audio və video (66) | Məhsul kateqoriyası (45) · Məhsul növü (46) · Qoşulma növü (47) · Marka (35) · Vəziyyət (8) · Çatdırılma (9) | Port · Qulaqlıq forması · Səs imkanları · Təyinat · İşləmə müddəti · Səs gücü · Suya davamlılıq · Bluetooth versiyası · Səsli köməkçi · Çatdırılma haqqı · Təhvil üsulu | — |
| Fototexnika (75) | Məhsul kateqoriyası (62) · Vəziyyət (8) · Çatdırılma (9) | Marka · Kamera sistemi · Kamera · Qətnamə · Simsiz bağlantı · Sensor formatı · Stabilizasiya · Obyektiv yuvası · Vizör · Yaddaş kartı · Çatdırılma haqqı · Təhvil üsulu | — |
| Smart saat və qolbaqlar (76) | Məhsul kateqoriyası (63) · Marka (35) · Model (13) · Korpus rəngi (64) · Ölçü (65) · Vəziyyət (8) · Çatdırılma (9) | Funksiyalar · Batareya tutumu · Ekran diaqonalı · Ekran texnologiyası · İşləmə müddəti · Simsiz bağlantı · Korpus materialı · Suya davamlılıq · Telefonla uyğunluq · Çatdırılma haqqı · Təhvil üsulu | — |
| Planşet və elektron kitablar (78) | Məhsul kateqoriyası (66) · Marka (35) · Model (67) · Rəng (68) · Yaddaş (52) · Sim-kart (44) · Vəziyyət (8) · Çatdırılma (9) | RAM · Şəbəkə · Funksiyalar · Batareya tutumu · Əməliyyat sistemi · Ekran diaqonalı · Kamera · Port · Ekran texnologiyası · Qətnamə · Yenilənmə tezliyi · Çatdırılma haqqı · Təhvil üsulu | — |
| Komponentlər və monitorlar (67) | Məhsul kateqoriyası (48) · Vəziyyət (8) · Çatdırılma (9) | Marka · Ekran ölçüsü · Ekran növü · Yenilənmə tezliyi · Ekran icazəsi · Port · Yaddaş qurğusu · RAM növü · Prosessor nüvələri · Reaksiya müddəti · Parlaqlıq · Ekran imkanları · Çatdırılma haqqı · Təhvil üsulu | — |
| Kompüter aksesuarları (68) | Aksesuar növü (49) · Vəziyyət (8) · Çatdırılma (9) | Marka · Qoşulma · Batareya tutumu · Port · Şarj gücü · Klaviatura mexanizmi · Siçanın maksimal həssaslığı · Çatdırılma haqqı · Təhvil üsulu | — |
| Şəbəkə və server avadanlığı (73) | Avadanlıq kateqoriyası (60) · Vəziyyət (8) · Çatdırılma (9) | Marka · Wi-Fi standartı · Protokol · LAN portları · Wi-Fi tezliyi · Çatdırılma haqqı · Təhvil üsulu | — |
| Ofis avadanlığı və istehlak materialları (74) | Məhsul kateqoriyası (61) · Vəziyyət (8) · Çatdırılma (9) | Marka · Çap texnologiyası · İkitərəfli çap · Mövzu · Kağız formatı · Çap sürəti · Xüsusi ofis texnikası · Printerin imkanları · Çatdırılma haqqı · Təhvil üsulu | — |
| Masaüstü kompüterlər (77) | Vəziyyət (8) · Çatdırılma (9) | Marka · Yaddaş · RAM · Təyinat · Prosessor · Videokart · Əməliyyat sistemi · Yaddaş qurğusu · RAM növü · Prosessor nüvələri · Kompüterin növü · Çatdırılma haqqı · Təhvil üsulu | — |
| Nömrələr və SIM-kartlar (71) | Operator (53) · Telefon nömrəsi (54) · Vəziyyət (8) · Çatdırılma (9) | Nömrənin ödəniş üsulu | Prefiks və nömrənin rəqəmləri |

## Nəqliyyat (1)

Ümumi axtarışda xüsusi filtrlər — Elan növü · Nəqliyyat vasitəsi

| Elan bölməsi | Formadakı xüsusi sahələr | Təsvirə əlavə oluna bilənlər | Ayrıca yoxlanmalı filtrlər |
|---|---|---|---|
| Ümumi (29) | Vəziyyət (8) · Çatdırılma (9) | Nəqliyyat vasitəsi | — |
| Avtomobillər (57) | Marka (12) · Model (13) · Rəng (14) · Yanacaq növü (15) · Mühərrik, sm³ (16) · Sürətlər qutusu (17) · Kuzov növü (18) · Ötürücü növü (19) · Buraxılış ili (20) · Yürüş, km (21) · Vəziyyət (8) | Qəza tarixçəsi · Boya · Avadanlıq · Kredit · Barter · Sükan · Mövcudluq · Hansı bazar üçün yığılıb · Mühərrikin gücü · Yerlərin sayı · İşlək vəziyyəti · Tam ötürücü sistemi | — |
| Ehtiyat hissələri və aksesuarlar (56) | Məhsul kateqoriyası (10) · Marka (11) · Vəziyyət (8) · Çatdırılma (9) | Mövzu · Avtomobil sistemi · Mühərrik detalı · Hissənin mənşəyi · Çatdırılma haqqı · Təhvil üsulu · Təkər məhsulu · Ölçü · Şinin eni · Profil · Diametr · Diskin bolt aralığı · Mövsüm | — |
| Motosikletlər və mopedlər (59) | Nəqliyyat növü (25) · Marka (26) · Model (13) · Mühərrikin həcmi, sm³ (27) · Buraxılış ili (20) · Yürüşü, km (28) · Vəziyyət (8) | Mühərrikin gücü | — |
| Yük maşınları və qoşqular (61) | Nəqliyyat növü (29) · Marka (11) · Kuzov növü (30) · Mühərrik, sm³ (31) · Buraxılış ili (32) · Yürüş, km (33) · Vəziyyət (8) | Mühərrikin gücü · Yerlərin sayı · Yükgötürmə qabiliyyəti | — |
| Aqrotexnika (62) | Texnika növü (34) · Marka (35) · Buraxılış ili (36) · Yürüşü, km (37) · Vəziyyət (8) | Mühərrikin gücü · Hərəkət sistemi · İşləmə saatı | — |
| Tikinti texnikası (58) | Texnika növü (22) · Marka (23) · Buraxılış ili (20) · Yürüşü, km (24) · Vəziyyət (8) | İşləmə saatı · Mühərrikin gücü · Hərəkət sistemi | — |
| Qeydiyyat nişanları (60) | Xüsusi sahə gəlmir | — | Nişanın kodu, seriyası və rəqəmləri |
| Su nəqliyyatı (63) | Texnika növü (38) · Vəziyyət (8) | Uzunluq · Mühərrikin gücü · Yerlərin sayı | — |
| Avtobuslar (64) | Marka (39) · Yanacaq növü (40) · Mühərrik, sm³ (16) · Buraxılış ili (20) · Yürüş, km (21) · Vəziyyət (8) | Oturacaq sayı · Mühərrikin gücü | — |

## Daşınmaz Əmlak (3)

Ümumi axtarışda xüsusi filtrlər — Elan növü · Rayon · Qəsəbə · Nişangah · Maliyyələşmə

| Elan bölməsi | Formadakı xüsusi sahələr | Təsvirə əlavə oluna bilənlər | Ayrıca yoxlanmalı filtrlər |
|---|---|---|---|
| Mənzillər (79) | Elan növü (69) · Kirayə müddəti (70) · Binanın tipi (71) · Sahə, m² (72) · Otaq sayı (73) · Yerləşmə yeri (74) | Mərtəbə · Binanın mərtəbə sayı · Çıxarış · Sənəd növü · Təmir · Mövzu · Elanı yerləşdirən · Planlaşdırma · Mənzilin şəraiti · Maliyyələşmə · Satış şərtləri · Yerləşdiyi bina · Əşya vəziyyəti | Rayon, qəsəbə, nişangah mətndə |
| Ümumi (31) | Uyğunsuz sahələr gizlədilib | Maliyyələşmə | Rayon, qəsəbə, nişangah mətndə |
| Həyət evləri, bağ evləri (80) | Əmlakın növü (75) · Elan növü (76) · Kirayə müddəti (70) · Sahə, м² (77) · Otaq sayı (73) · Yerləşmə yeri (74) | Həyətin sahəsi · Kommunal xətlər · Çıxarış · Təmir · Elanı yerləşdirən · Evin mərtəbə sayı · Digər kommunal imkanlar · Maliyyələşmə · Satış şərtləri | Rayon, qəsəbə, nişangah mətndə |
| Torpaq (81) | Sahə, sot (78) · Yerləşdirmə yeri (79) | Çıxarış · Elanı yerləşdirən · Təyinat · Əməliyyat · Kommunal xətlər · Maliyyələşmə · Satış şərtləri | Rayon, qəsəbə, nişangah mətndə |
| Obyektlər və ofislər (82) | Əmlakın növü (80) · Elan növü (81) · Yerləşdirmə yeri (79) | Sahə · Mərtəbə · Çıxarış · Təmir · Mövzu · Elanı yerləşdirən · Obyektin təyinatı · Maliyyələşmə · Satış şərtləri · Yerləşdiyi bina · Otaq sayı · Bina tipi | Rayon, qəsəbə, nişangah mətndə |
| Qarajlar (83) | Xüsusi sahə gəlmir | Əməliyyat · Sahə · Elanı yerləşdirən · Kommunal xətlər · En · Uzunluq · Hündürlük · Tikinti materialı · Sənəd növü · Maliyyələşmə · Satış şərtləri · Yerləşdiyi bina | Rayon, qəsəbə, nişangah mətndə |
| Xaricdə əmlak (84) | Elan növü (82) · Sahə, м² (83) | Ölkə | — |

## Şəxsi Əşyalar (6)

Ümumi axtarışda xüsusi filtrlər — Mövzu · Toy geyimi və aksesuarı · Çatdırılma haqqı · Təhvil üsulu

| Elan bölməsi | Formadakı xüsusi sahələr | Təsvirə əlavə oluna bilənlər | Ayrıca yoxlanmalı filtrlər |
|---|---|---|---|
| İtmiş əşyalar (116) | Xüsusi sahə gəlmir | Əşya növü · Yer növü | — |
| Geyim və ayaqqabılar (111) | Cins (94) · Geyim növü (95) · Geyim tipi (96) · Ölçü (65) · Brend (97) · Mövsüm (98) · Vəziyyət (8) · Çatdırılma (9) | Mövzu · Toy geyimi və aksesuarı · Parça və material · Rəng · Çatdırılma haqqı · Təhvil üsulu | — |
| Saat və zinət əşyaları (113) | Məhsul kateqoriyası (101) · Məhsul növü (46) · Material (102) · Vəziyyət (8) · Çatdırılma (9) | Rəng · Saat mexanizmi · Saatın bağlanması · Korpus diametri · Çatdırılma haqqı · Təhvil üsulu | — |
| Aksesuarlar (114) | Aksesuar növü (103) · Vəziyyət (8) · Çatdırılma (9) | Mövzu · Toy geyimi və aksesuarı · Parça və material · Rəng · Çatdırılma haqqı · Təhvil üsulu | — |
| Ümumi (34) | Vəziyyət (8) · Çatdırılma (9) | Mövzu · Toy geyimi və aksesuarı · Çatdırılma haqqı · Təhvil üsulu | — |
| Sağlamlıq və gözəllik (112) | Məhsul kateqoriyası (99) · Məhsul növü (46) · Сins (100) · Vəziyyət (8) · Çatdırılma (9) | Həcm · Ətir qrupu · Çatdırılma haqqı · Təhvil üsulu | — |
| Tütün qızdırıcıları və aksesuarları (115) | Məhsul kateqoriyası (104) · Vəziyyət (8) · Çatdırılma (9) | Çatdırılma haqqı · Təhvil üsulu | — |

## Ev və bağ üçün (8)

Ümumi axtarışda xüsusi filtrlər — Mövzu · Ofis ləvazimatı · Çatdırılma haqqı · Təhvil üsulu

| Elan bölməsi | Formadakı xüsusi sahələr | Təsvirə əlavə oluna bilənlər | Ayrıca yoxlanmalı filtrlər |
|---|---|---|---|
| Məişət texnikası (117) | Texnika növü (105) · Vəziyyət (8) · Çatdırılma (9) | Həcm · Enerji sinfi · Soyutma sistemi · Hündürlük · En · Camaşır tutumu · Yükləmə növü · Sıxma sürəti · Qab tutumu · Səs səviyyəsi · Soyutma gücü · Otaq sahəsi · Güc · Sorma gücü · Funksiyalar · Soyuducunun quruluşu · Qabyuyanın ölçüsü · Çatdırılma haqqı · Təhvil üsulu | — |
| Mebellər (118) | Mebel növü (106) · Məhsul növü (46) · Məhsul çeşidi (107) · Vəziyyət (8) · Çatdırılma (9) | Mövzu · Mebelin təyinatı · Rəng · Əsas material · Yataq ölçüsü · Çatdırılma haqqı · Təhvil üsulu | — |
| Qab-qacaq və mətbəx ləvazimatları (120) | Məhsul kateqoriyası (109) · Vəziyyət (8) · Çatdırılma (9) | Qabın materialı · Çatdırılma haqqı · Təhvil üsulu | — |
| Xalçalar və aksesuarlar (125) | Məhsul kateqoriyası (114) · Vəziyyət (8) · Çatdırılma (9) | Parça və material · Toxunuş · Xalçanın ölçüsü · Çatdırılma haqqı · Təhvil üsulu | — |
| Ümumi (36) | Vəziyyət (8) · Çatdırılma (9) | Mövzu · Ofis ləvazimatı · Çatdırılma haqqı · Təhvil üsulu | — |
| Dekor və interyer (121) | Məhsul kateqoriyası (110) · Məhsul növü (46) · Vəziyyət (8) · Çatdırılma (9) | Əsas material · Çatdırılma haqqı · Təhvil üsulu | — |
| Bağ və bostan (122) | Məhsul kateqoriyası (111) · Məhsul növü (46) · Vəziyyət (8) · Çatdırılma (9) | Enerji mənbəyi · Çatdırılma haqqı · Təhvil üsulu | — |
| Bitkilər (126) | Bitki növü (115) · Çatdırılma (9) | Qabın materialı · Çatdırılma haqqı · Təhvil üsulu | — |
| Təmir və tikinti (119) | Məhsul kateqoriyası (108) · Məhsul növü (46) · Məhsul çeşidi (107) · Çatdırılma (9) | Mövzu · Qapı və hissələri · Enerji mənbəyi · Çatdırılma haqqı · Təhvil üsulu | — |
| Ev və bağ üçün işıqlandırma (123) | Məhsul kateqoriyası (112) · Vəziyyət (8) · Çatdırılma (9) | Enerji mənbəyi · Çatdırılma haqqı · Təhvil üsulu | — |
| Ev tekstili (124) | Tekstil növü (113) · Məhsul növü (46) · Vəziyyət (8) · Çatdırılma (9) | Parça və material · Yataq ölçüsü · Çatdırılma haqqı · Təhvil üsulu | — |
| Ev təsərrüfatı malları (127) | Məhsul kateqoriyası (116) · Çatdırılma (9) · Vəziyyət (8) | Mövzu · Məişət kimyası · Həcm · Yuyucu vasitənin forması · Çatdırılma haqqı · Təhvil üsulu | — |
| Ərzaq (128) | Ərzaq növü (117) · Çatdırılma (9) | Qəhvə forması · Çatdırılma haqqı · Təhvil üsulu | — |

## Heyvanlar (22)

Ümumi axtarışda xüsusi filtrlər — Cinsiyyət

| Elan bölməsi | Formadakı xüsusi sahələr | Təsvirə əlavə oluna bilənlər | Ayrıca yoxlanmalı filtrlər |
|---|---|---|---|
| İtlər (155) | Cins (134) · Çatdırılma (9) | Cinsiyyət · Peyvənd | — |
| Pişiklər (158) | Cins (136) · Çatdırılma (9) | Cinsiyyət · Peyvənd | — |
| Quşlar (154) | Çatdırılma (9) | Quş növü · Cinsiyyət | — |
| Akvariumlar və balıqlar (157) | Çatdırılma (9) | Mövzu · Akvarium avadanlığı · Akvariumun həcmi · Akvariumun forması | — |
| Ümumi (50) | Vəziyyət (8) · Çatdırılma (9) | Cinsiyyət | — |
| Heyvanlar üçün məhsullar və yemlər (156) | Məhsul kateqoriyası (135) · Çatdırılma (9) | Yem forması · Çatdırılma haqqı · Təhvil üsulu | — |
| K/t heyvanları (159) | Çatdırılma (9) | Mövzu · Heyvan növü · Cinsiyyət | — |
| Dovşanlar (160) | Çatdırılma (9) | Dovşan cinsi · Cinsiyyət · Peyvənd | — |
| Gəmiricilər (161) | Çatdırılma (9) | Gəmirici növü · Cinsiyyət | — |
| Atlar (162) | Çatdırılma (9) | At cinsi · Cinsiyyət | — |
| Tısbağalar (163) | Çatdırılma (9) | Tısbağa növü · Cinsiyyət | — |
| Digər heyvanlar (164) | Çatdırılma (9) | Heyvan növü · Cinsiyyət | — |

## Məişət texnikası (9)

Ümumi axtarışda xüsusi filtrlər — Texnika növü · Həcm · Enerji sinfi · Soyutma sistemi · Hündürlük · En · Camaşır tutumu · Yükləmə növü · Sıxma sürəti · Qab tutumu · Səs səviyyəsi · Soyutma gücü · Otaq sahəsi · Güc · Sorma gücü · Funksiyalar · Soyuducunun quruluşu · Qabyuyanın ölçüsü · Çatdırılma haqqı · Təhvil üsulu

| Elan bölməsi | Formadakı xüsusi sahələr | Təsvirə əlavə oluna bilənlər | Ayrıca yoxlanmalı filtrlər |
|---|---|---|---|
| Ümumi (37) | Vəziyyət (8) · Çatdırılma (9) | Texnika növü · Həcm · Enerji sinfi · Soyutma sistemi · Hündürlük · En · Camaşır tutumu · Yükləmə növü · Sıxma sürəti · Qab tutumu · Səs səviyyəsi · Soyutma gücü · Otaq sahəsi · Güc · Sorma gücü · Funksiyalar · Soyuducunun quruluşu · Qabyuyanın ölçüsü · Çatdırılma haqqı · Təhvil üsulu | — |

## Hobbi və Asudə (17)

Ümumi axtarışda xüsusi filtrlər — —

| Elan bölməsi | Formadakı xüsusi sahələr | Təsvirə əlavə oluna bilənlər | Ayrıca yoxlanmalı filtrlər |
|---|---|---|---|
| Velosipedlər (130) | Velosiped növü (118) · Vəziyyət (8) · Çatdırılma (9) | Rəng · Təkər diametri · Əyləc · Çərçivə materialı · Sürət sayı · Çatdırılma haqqı · Təhvil üsulu | — |
| Musiqi alətləri (132) | Alət növü (120) · Vəziyyət (8) · Çatdırılma (9) | Mövzu · Milli musiqi aləti · Səslənmə · Çatdırılma haqqı · Təhvil üsulu | — |
| İdman və asudə (129) | Məhsul kateqoriyası (7) · Vəziyyət (8) · Çatdırılma (9) | Mövzu · Elektrik nəqliyyatı · Təkər diametri · Çatdırılma haqqı · Təhvil üsulu | — |
| Kitab və jurnallar (133) | Məhsul kateqoriyası (121) · Çatdırılma (9) | Mövzu · Kitab növü · Nəşrin dili · Cild · Səhifə sayı · Çatdırılma haqqı · Təhvil üsulu | — |
| Kempinq, ovçuluq və balıqçılıq (134) | Məhsul kateqoriyası (122) · Vəziyyət (8) · Çatdırılma (9) | Çadır tutumu · Çatdırılma haqqı · Təhvil üsulu | — |
| Ümumi (45) | Vəziyyət (8) · Çatdırılma (9) | — | — |
| Kolleksiyalar (131) | Kolleksiya kateqoriyası (119) · Çatdırılma (9) | Sikkənin materialı · Çatdırılma haqqı · Təhvil üsulu | — |
| Tanışlıq (135) | Elan növü (123) · Tanışlıq məqsədi (124) · Yaş (125) | — | — |
| Biletlər və səyahət (136) | Elan növü (126) | Biletin formatı | — |

## Uşaq üçün (21)

Ümumi axtarışda xüsusi filtrlər — Çatdırılma haqqı · Təhvil üsulu

| Elan bölməsi | Formadakı xüsusi sahələr | Təsvirə əlavə oluna bilənlər | Ayrıca yoxlanmalı filtrlər |
|---|---|---|---|
| Uşaq arabaları (141) | Çatdırılma (9) · Vəziyyət (8) | Mövzu · Uşağın maksimal çəkisi · Minimum yaş · Maksimum yaş · Minimum yaş, ayla · Arabanın çəkisi · Araba növü · Arabanın imkanları · Araba aksesuarı · Rəng · Təkər sayı · Çatdırılma haqqı · Təhvil üsulu | — |
| Oyuncaqlar (137) | Oyuncaq növü (127) · Vəziyyət (8) · Çatdırılma (9) | Mövzu · Oyuncaq nəqliyyat · Əsas material · Çatdırılma haqqı · Təhvil üsulu | — |
| Çarpayılar və beşiklər (140) | Məhsul kateqoriyası (130) · Vəziyyət (8) · Çatdırılma (9) | Əsas material · Yataq ölçüsü · Siyirmə · Çatdırılma haqqı · Təhvil üsulu | — |
| Uşaq avtomobilləri (142) | Çatdırılma (9) · Vəziyyət (8) | Hərəkət növü · Rəng · Çatdırılma haqqı · Təhvil üsulu | — |
| Ümumi (49) | Vəziyyət (8) · Çatdırılma (9) | Çatdırılma haqqı · Təhvil üsulu | — |
| Uşaq geyimi (138) | Geyim tipi (128) · Geyim növü (95) · Ölçü (65) · Çatdırılma (9) · Vəziyyət (8) | Parça və material · Rəng · Boy (sm) · Çatdırılma haqqı · Təhvil üsulu | — |
| Məktəblilər üçün (139) | Məhsul kateqoriyası (129) · Vəziyyət (8) · Çatdırılma (9) | Mövzu · Fənn · Sinif · Nəşrin dili · Çatdırılma haqqı · Təhvil üsulu | — |
| Qidalanma oturacaqları (143) | Vəziyyət (8) · Çatdırılma (9) | Oturacağın imkanları · Rəng · Əsas material · Çatdırılma haqqı · Təhvil üsulu | — |
| Uşaq mebeli (144) | Mebel növü (131) · Çatdırılma (9) · Vəziyyət (8) | Əsas material · Yataq ölçüsü · Siyirmə · Çatdırılma haqqı · Təhvil üsulu | — |
| Yürütəclər (145) | Vəziyyət (8) · Çatdırılma (9) | Yürütəc növü · Rəng · Təkər sayı · Çatdırılma haqqı · Təhvil üsulu | — |
| Avtomobil oturacaqları (146) | Vəziyyət (8) · Çatdırılma (9) | Uşağın maksimal çəkisi · Uşağın minimal çəkisi · Minimum yaş · Maksimum yaş · Minimum yaş, ayla · Bərkitmə · Oturacaq növü · Təhlükəsizlik standartı · Təhlükəsizlik kəməri · Rəng · Oturacağın istiqaməti · Çatdırılma haqqı · Təhvil üsulu | — |
| Hamam və gigiyena (147) | Məhsul kateqoriyası (132) · Vəziyyət (8) · Çatdırılma (9) | Uşağın maksimal çəkisi · Uşağın minimal çəkisi · Paketdə say · Bez ölçüsü · Xüsusiyyətlər · Çatdırılma haqqı · Təhvil üsulu | — |
| Uşaq qidası və bəslənməsi (148) | Məhsul kateqoriyası (133) · Vəziyyət (8) · Çatdırılma (9) | Həcm · Qabın materialı · Çatdırılma haqqı · Təhvil üsulu | — |
| Uşaq daşıyıcıları (149) | Çatdırılma (9) · Vəziyyət (8) | Daşıyıcı növü · Parça və material · Rəng · Çatdırılma haqqı · Təhvil üsulu | — |
| Manejlər (150) | Vəziyyət (8) · Çatdırılma (9) | Manej növü · Rəng · Çatdırılma haqqı · Təhvil üsulu | — |
| Sürüşkənlər və meydançalar (151) | Çatdırılma (9) | Meydança avadanlığı · Əsas material · Çatdırılma haqqı · Təhvil üsulu | — |
| Uşaq tekstili (152) | Vəziyyət (8) · Çatdırılma (9) | Tekstil növü · Parça və material · Yataq ölçüsü · Çatdırılma haqqı · Təhvil üsulu | — |
| Digər (153) | Çatdırılma (9) | Uşaq ləvazimatı · Çatdırılma haqqı · Təhvil üsulu | — |

## İş elanları (18)

Ümumi axtarışda xüsusi filtrlər — Maaş dövrü · İş formatı · Məşğulluq növü · Dil bilikləri

| Elan bölməsi | Formadakı xüsusi sahələr | Təsvirə əlavə oluna bilənlər | Ayrıca yoxlanmalı filtrlər |
|---|---|---|---|
| Vakansiyalar (165) | Fəaliyyət sahəsi (137) · İxtisas (138) · Şirkət növü (139) · İş qrafiki (140) · İş təcrübəsi (141) · Təhsil (142) · İş yerinin ünvanı (143) · Distant iş (144) | Mövzu · Maaş dövrü · Vəzifə · İş formatı · Məşğulluq növü · Dil bilikləri | — |
| İş axtarıram (166) | Fəaliyyət sahəsi (145) · İxtisas (138) · İş qrafiki (146) · İş təcrübəsi (147) · Təhsil (148) · Distant iş (144) | Mövzu · Maaş dövrü · Vəzifə · İş formatı · Məşğulluq növü · Dil bilikləri | — |
| Ümumi (46) | Uyğunsuz sahələr gizlədilib | Maaş dövrü · İş formatı · Məşğulluq növü · Dil bilikləri | — |

## Telefonlar (5)

Ümumi axtarışda xüsusi filtrlər — Marka · Yaddaş · RAM · Vəziyyət · Əməliyyat sistemi · Mobil şəbəkə · SIM formatı · Çatdırılma haqqı · Təhvil üsulu

| Elan bölməsi | Formadakı xüsusi sahələr | Təsvirə əlavə oluna bilənlər | Ayrıca yoxlanmalı filtrlər |
|---|---|---|---|
| Ümumi (33) | Vəziyyət (8) · Çatdırılma (9) | Marka · Yaddaş · RAM · Əməliyyat sistemi · Mobil şəbəkə · SIM formatı · Çatdırılma haqqı · Təhvil üsulu | — |

## İtmiş əşyalar (20)

Ümumi axtarışda xüsusi filtrlər — Hadisə · Nə itib və ya tapılıb? · Yer növü

| Elan bölməsi | Formadakı xüsusi sahələr | Təsvirə əlavə oluna bilənlər | Ayrıca yoxlanmalı filtrlər |
|---|---|---|---|
| Ümumi (48) | Uyğunsuz sahələr gizlədilib | Hadisə · Nə itib və ya tapılıb? · Yer növü | — |

## Kompüterlər (7)

Ümumi axtarışda xüsusi filtrlər — Marka · Yaddaş · RAM · Prosessor · Videokart · Vəziyyət · Əməliyyat sistemi · Yaddaş qurğusu · RAM növü · Prosessor nüvələri · Çatdırılma haqqı · Təhvil üsulu

| Elan bölməsi | Formadakı xüsusi sahələr | Təsvirə əlavə oluna bilənlər | Ayrıca yoxlanmalı filtrlər |
|---|---|---|---|
| Ümumi (35) | Vəziyyət (8) · Çatdırılma (9) | Marka · Yaddaş · RAM · Prosessor · Videokart · Əməliyyat sistemi · Yaddaş qurğusu · RAM növü · Prosessor nüvələri · Çatdırılma haqqı · Təhvil üsulu | — |

## Təmir tikinti (10)

Ümumi axtarışda xüsusi filtrlər — Məhsul qrupu · Enerji mənbəyi · Satış forması · Çatdırılma haqqı · Təhvil üsulu

| Elan bölməsi | Formadakı xüsusi sahələr | Təsvirə əlavə oluna bilənlər | Ayrıca yoxlanmalı filtrlər |
|---|---|---|---|
| Ümumi (38) | Vəziyyət (8) · Çatdırılma (9) | Məhsul qrupu · Enerji mənbəyi · Satış forması · Çatdırılma haqqı · Təhvil üsulu | — |

## Zoo məhsullar (11)

Ümumi axtarışda xüsusi filtrlər — Heyvan · Məhsul növü · Yem forması · Satış forması · Çatdırılma haqqı · Təhvil üsulu

| Elan bölməsi | Formadakı xüsusi sahələr | Təsvirə əlavə oluna bilənlər | Ayrıca yoxlanmalı filtrlər |
|---|---|---|---|
| Ümumi (39) | Vəziyyət (8) · Çatdırılma (9) | Heyvan · Məhsul növü · Yem forması · Satış forması · Çatdırılma haqqı · Təhvil üsulu | — |

## Bazarlıq (12)

Ümumi axtarışda xüsusi filtrlər — Ərzaq növü · Satış forması · Qəhvə forması · Çatdırılma haqqı · Təhvil üsulu

| Elan bölməsi | Formadakı xüsusi sahələr | Təsvirə əlavə oluna bilənlər | Ayrıca yoxlanmalı filtrlər |
|---|---|---|---|
| Ümumi (40) | Vəziyyət (8) · Çatdırılma (9) | Ərzaq növü · Satış forması · Qəhvə forması · Çatdırılma haqqı · Təhvil üsulu | — |

## Avadanlıqlar (13)

Ümumi axtarışda xüsusi filtrlər — Satış forması · Avadanlığın təyinatı · Əməliyyat · Çatdırılma haqqı · Təhvil üsulu

| Elan bölməsi | Formadakı xüsusi sahələr | Təsvirə əlavə oluna bilənlər | Ayrıca yoxlanmalı filtrlər |
|---|---|---|---|
| Ümumi (41) | Vəziyyət (8) · Çatdırılma (9) | Satış forması · Avadanlığın təyinatı · Əməliyyat · Çatdırılma haqqı · Təhvil üsulu | — |

## Ehtiyat hissələri və aksesuarlar (14)

Ümumi axtarışda xüsusi filtrlər — Məhsul növü · Hissənin mənşəyi · Çatdırılma haqqı · Təhvil üsulu

| Elan bölməsi | Formadakı xüsusi sahələr | Təsvirə əlavə oluna bilənlər | Ayrıca yoxlanmalı filtrlər |
|---|---|---|---|
| Ümumi (42) | Vəziyyət (8) · Çatdırılma (9) | Məhsul növü · Hissənin mənşəyi · Çatdırılma haqqı · Təhvil üsulu | — |

## Geyimlər (Kişi, Qadın, Uşaq) (15)

Ümumi axtarışda xüsusi filtrlər — Satış forması · Kim üçün · Geyim növü · Ölçü · Parça və material · Rəng · Çatdırılma haqqı · Təhvil üsulu

| Elan bölməsi | Formadakı xüsusi sahələr | Təsvirə əlavə oluna bilənlər | Ayrıca yoxlanmalı filtrlər |
|---|---|---|---|
| Ümumi (43) | Vəziyyət (8) · Çatdırılma (9) | Satış forması · Kim üçün · Geyim növü · Ölçü · Parça və material · Rəng · Çatdırılma haqqı · Təhvil üsulu | — |

## Gözəllik və Sağlamlıq (16)

Ümumi axtarışda xüsusi filtrlər — Satış forması · Məhsul növü · Həcm · Ətir qrupu · Çatdırılma haqqı · Təhvil üsulu

| Elan bölməsi | Formadakı xüsusi sahələr | Təsvirə əlavə oluna bilənlər | Ayrıca yoxlanmalı filtrlər |
|---|---|---|---|
| Ümumi (44) | Vəziyyət (8) · Çatdırılma (9) | Satış forması · Məhsul növü · Həcm · Ətir qrupu · Çatdırılma haqqı · Təhvil üsulu | — |

## Outlet (19)

Ümumi axtarışda xüsusi filtrlər — Satış forması · Məhsul qrupu · Endirim səbəbi · Endirim · Çatdırılma haqqı · Təhvil üsulu

| Elan bölməsi | Formadakı xüsusi sahələr | Təsvirə əlavə oluna bilənlər | Ayrıca yoxlanmalı filtrlər |
|---|---|---|---|
| Ümumi (47) | Vəziyyət (8) · Çatdırılma (9) | Satış forması · Məhsul qrupu · Endirim səbəbi · Endirim · Çatdırılma haqqı · Təhvil üsulu | — |

## Hazır Bizneslər (23)

Ümumi axtarışda xüsusi filtrlər — Fəaliyyət sahəsi · Qiymətə daxildir

| Elan bölməsi | Formadakı xüsusi sahələr | Təsvirə əlavə oluna bilənlər | Ayrıca yoxlanmalı filtrlər |
|---|---|---|---|
| Ümumi (51) | Uyğunsuz sahələr gizlədilib | Fəaliyyət sahəsi · Qiymətə daxildir | — |

## Tibbi Məhsullar (24)

Ümumi axtarışda xüsusi filtrlər — Mövzu · Tibbi məhsul · İstifadə yeri · Çatdırılma haqqı · Təhvil üsulu

| Elan bölməsi | Formadakı xüsusi sahələr | Təsvirə əlavə oluna bilənlər | Ayrıca yoxlanmalı filtrlər |
|---|---|---|---|
| Ümumi (52) | Vəziyyət (8) · Çatdırılma (9) | Mövzu · Tibbi məhsul · İstifadə yeri · Çatdırılma haqqı · Təhvil üsulu | — |

## Qızıl Zinət Əşyaları (25)

Ümumi axtarışda xüsusi filtrlər — Zinət əşyası · Əyar · Çəki · Çatdırılma haqqı · Təhvil üsulu

| Elan bölməsi | Formadakı xüsusi sahələr | Təsvirə əlavə oluna bilənlər | Ayrıca yoxlanmalı filtrlər |
|---|---|---|---|
| Ümumi (53) | Vəziyyət (8) · Çatdırılma (9) | Zinət əşyası · Əyar · Çəki · Çatdırılma haqqı · Təhvil üsulu | — |

## Restoranlar, Kafelər (26)

Ümumi axtarışda xüsusi filtrlər — Məkan növü · Mətbəx · Tutum

| Elan bölməsi | Formadakı xüsusi sahələr | Təsvirə əlavə oluna bilənlər | Ayrıca yoxlanmalı filtrlər |
|---|---|---|---|
| Ümumi (54) | Uyğunsuz sahələr gizlədilib | Məkan növü · Mətbəx · Tutum | — |

## Qida Məhsulları (27)

Ümumi axtarışda xüsusi filtrlər — Ərzaq növü · Satış forması · Qəhvə forması · Çatdırılma haqqı · Təhvil üsulu

| Elan bölməsi | Formadakı xüsusi sahələr | Təsvirə əlavə oluna bilənlər | Ayrıca yoxlanmalı filtrlər |
|---|---|---|---|
| Ümumi (55) | Vəziyyət (8) · Çatdırılma (9) | Ərzaq növü · Satış forması · Qəhvə forması · Çatdırılma haqqı · Təhvil üsulu | — |

## İdman və əyləncə (28)

| Elan bölməsi | Formadakı xüsusi sahələr | Təsvirə əlavə oluna bilənlər | Ayrıca yoxlanmalı filtrlər |
|---|---|---|---|
| İdman və əyləncə (28) | Məhsul kateqoriyası (7) · Vəziyyət (8) · Çatdırılma (9) | Fəaliyyət · Təkər diametri · Biletin formatı | — |
