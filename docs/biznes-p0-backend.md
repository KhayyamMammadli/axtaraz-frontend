# Biznes paketləri · P0, P1, P2 və P3 üzrə proqramçıya qalan işlər

Bu siyahıdakı nömrələr [iş planı](biznes-paketleri-prioritetler.md) ilə eynidir. Lokal qaralama yalnız həmin cihazda saxlanılır. Sınaq balansı real hesabı dəyişmir.

[38 profil funksiyası üzrə ayrıca təhvil siyahısı](biznes-38-backend.md) hər nömrə üçün brauzerdəki işi və serverdə yoxlanmalı nəticəni göstərir.

## P0 · Aktiv biznesin paketini dəyişmək

- Sahibkarın icazəsini və aktiv paketi yoxlayın. Ödənişdən əvvəl server cari və yeni paketi, başlama və bitmə vaxtını, qalan günləri, qalan və ümumi elan limitini, reklam balansını, reklam endirimini və ödəniləcək məbləği qaytarsın.
- Dərhal keçid yalnız daha yuxarı paketə açıqdır. Bitmə vaxtı dəyişmir. Eyni müddət üçün güzəştli qiymətlər arasındakı fərqi qalan günlərin ümumi günlərə nisbətinə vurun. Başlanmış gün tam sayılır. Reklam balansına eyni nisbətlə endirimsiz qiymət fərqini, elan limitinə isə limit fərqini əlavə edin. Əvvəlki istifadə və xərclər qalır. Ardıcıl keçidlərin paylarını toplayıb pulu qəpiyə yuvarlaqlaşdırın, elan sayını aşağı tamlayın. Yeni reklam endirimi keçid anından tətbiq edilsin.
- Məsələn, 30 günlük Plus paketində 15 gün, 40 elan və 29 ₼ qalıb. Pro-ya dərhal keçid üçün 40 ₼ alın. Qalıq 140 elan və 69 ₼, ümumi limit 200 elan, reklam endirimi 22% olsun.
- Müddətin sonunda keçid üçün yeni paketi tam qiymətinə əvvəlcədən ödəmək olar. Aşağı paket yalnız bu qaydada açılır. Cari qalıqlar həmin anadək işləyir. Yeni müddət başlayanda yeni limit və balans açılır. Elanların öz bitmə tarixi dəyişmir. Artıq ödənmiş növbəti paketi ikinci dəfə satmayın və cari paketi yüksəldəndə dəyişməyin.
- Qiymət və ya qalıq dəyişərsə yenidən təsdiq alın. Ödəniş təsdiqlənəndən sonra keçidi bir əməliyyatla yalnız bir dəfə tətbiq edin. Uğursuz ödəniş paketi dəyişməsin. Sınaq hesablamaları real balansın mənbəyi deyil.

## P0 · Limit və ödəniş

| № | Serverdə görüləcək iş | Necə yoxlayaq? |
|---|---|---|
| 9 | Biznesin sahibini, paket müddətini və qalan limiti yoxlayın. Elan dərc ediləndə limiti bir dəfə azaldın. Eyni sorğu təkrarlansa, əvvəlki nəticəni qaytarın. Biznes məlumatında `listings.limit` və `listings.remaining` göndərin. | Bir yer qaldıqda iki pəncərədən eyni vaxtda iki elan göndərin. Yalnız biri dərc olunmalıdır. Redaktə limiti azaltmamalıdır. |
| 18 | Tarifi server hesablasın. Əvvəl paket endirimini, sonra reklam balansını çıxın. Yalnız qalan məbləği ödənişə göndərin. Xidmət və balans əməliyyatı bir dəfə qeydə alınsın. Uğursuz ödənişdə tutulan balansı qaytarın. | 10 ₼ tarif, 17% endirim və 0,30 ₼ balansla əlavə ödəniş 8 ₼ olmalıdır. Balans sıfır olanda eyni xidmət aktiv paketlə 8,30 ₼ olmalıdır. |

**Ödəniş cavabı üçün təklif.** Frontend `announcement_service` üçün qiymət hesablananda və ödəniş başlayanda aşağıdakı əlavə məlumatı oxuyur. `ad_credit` daxilində rəqəmlər qəpiklədir. `discount` endirimin məbləğidir. `amount` yalnız əlavə ödənişdir.

```json
{
  "amount": 800,
  "amount_azn": "8.00",
  "ad_credit": { "tariff": 1000, "discount": 170, "before": 30, "debit": 30, "remaining": 0 }
}
```

## P0 · Profil və statistika

Biznesi yaradanda və redaktə edəndə eyni məlumatları qəbul edin. Redaktə icazəsini serverdə yoxlayın. Təsdiqdən sonra məlumatı başqa cihazda da qaytarın. Yeni sahələr üçün server və frontend sorğularını birlikdə yoxlamaq qalır.

| № | Serverdə görüləcək iş | Necə yoxlayaq? |
|---|---|---|
| 3 | Loqonu yeniləmək və silmək üçün şəkil yükləməni redaktəyə qoşun. | Təsdiqdən sonra kartda və profildə eyni loqo görünsün. |
| 4 | Örtük şəklinin yenilənməsini ayrıca saxlayın. | Yalnız örtüyü dəyişəndə loqo olduğu kimi qalsın. |
| 10 | Ünvanı və koordinatları birlikdə saxlayın. Ünvan dəyişib yeni nöqtə seçilməyibsə köhnə koordinatları silin. | Yeni ünvan köhnə xəritə nöqtəsini açmasın. |
| 11 | Hər günün iş saatlarını, fasilələri və bağlı günləri Bakı vaxtı ilə saxlayın. | Şənbə üçün ayrı vaxt qoyun. Bağlı bazar günü əvvəlki saatlar qayıtmasın. |
| 12 | Yaratma və redaktədə eyni sosial şəbəkələri dəstəkləyin. Silinmiş linki yenidən qaytarmayın. | Bir linki silin, digərini dəyişin. Başqa cihazda hər ikisini yoxlayın. |
| 14 | WhatsApp nömrəsini əsas əlaqə nömrəsindən ayrıca saxlayın və geri qaytarın. | İki fərqli nömrə ilə zəng və WhatsApp ayrı ünvanlara getsin. |
| 17 | Profil baxışını və elan baxışlarını ayrı sayın. `profile_views` və `products_views_sum` sahələrini qaytarın. Hər elan üzrə bölgünü yalnız səlahiyyətli hesaba verin. | 12 profil və 30 elan baxışı cəmi 42 olsun. Məlum olmayan göstəricini sıfır kimi göndərməyin. |

## P1 · Profilin yaradılması, redaktəsi və dərci

Aşağıdakı sətirlərdə əlaqəli funksiyalar birləşdirilib. Mövcud imkanları əvvəl real hesabla yoxlayın. Hazır işləyənləri yenidən qurmağa ehtiyac yoxdur.

| № | Proqramçı nə etməlidir? | Qəbul yoxlaması |
|---|---|---|
| 20, 37 | Layihəni müştəriyə və qalereyadakı şəkilə bağlayın. Adın dərci üçün razılığı saxlayın. | Şəkillərin sırası dəyişəndə layihənin şəkli dəyişməsin. Razılıq götürüləndə ad gizlənsin. |
| 21 | Foto və videoların sırasını, yenilənməsini və silinməsini saxlayın. Hazırda video üçün YouTube və Vimeo linki var. Fayl yüklənəcəksə, onu ayrıca emal edin. | İki şəkli və iki videonu dəyişib başqa cihazda eyni ardıcıllıqla açın. |
| 22, 23 | Hər hesabın biznes üzrə bir reytinqi olsun. Rəyi və cavabı təsdiqdən sonra dərc edin. Cavabı yalnız səlahiyyətli şəxs yaza bilsin. | Təkrar qiymət orta balı iki dəfə artırmasın. Sahib öz biznesinə rəy yazmasın. Cavab düzgün rəyin altında açılsın. |
| 26, 65 | Sualları, cavabları, sıralarını, axtarış başlığını və təsvirini saxlayın. Açıq profilin başlıq və təsvirini təsdiqlənmiş mətndən yaradın. | Boş başlıqda biznes adı, boş təsvirdə tanıtım mətni çıxsın. Təsdiqsiz mətn görünməsin. |
| 36, 38 | Komandanı və tərəfdaşları şəkil, vəzifə, link, sıra və razılıqla saxlayın. | Komandada göstərilən şəxs avtomatik hesaba giriş almasın. Razılığı olmayan tərəfdaş dərc edilməsin. |
| 40 | Tədbirin başlanğıcını, sonunu və yerini saxlayın. Bakı vaxtı ilə arxivə keçirin. | Bitmə vaxtı varsa tədbir sonadək aktual qalsın. Yoxdursa başlanğıc vaxtında arxivə keçsin. |
| 43, 44 | Menyu, vitrin, bölmə sırası və gizlətmə seçimlərini hər biznes üçün ayrıca saxlayın. Dərcdə paket hüquqlarını yoxlayın. | Gizlədilən bölmə köhnə linkdən də açılmasın. Qonağın gördüyü sıra sahibkarın təsdiqlədiyi sıra ilə eyni olsun. |
| 55 | Hər filialın ünvanını, nömrəsini və iş saatlarını saxlayın. Paket həddini server yoxlasın. | Limit dolanda yeni filial əlavə edilməsin. Mövcud filialı redaktə etmək mümkün olsun. |

## P1 · Müraciətlər, komanda və hesabatlar

| № | Proqramçı nə etməlidir? | Qəbul yoxlaması |
|---|---|---|
| 32, 33, 34 | Qiymət sorğusuna və geri zəngə ayrıca nömrə verin. Biznesi, müştərini, varsa elanı, razılıq vaxtını, telefon və istənilən zəng vaxtını saxlayın. | Bir söhbətdə iki sorğu və cavab olsun. Hər ikisi ayrıca qalsın. Hazırkı tarixçə mesajın ilk sətrinə əsaslanır. |
| 45, 46, 47, 48 | Sorğunun suallarını, cavablarını, müştəri nömrəsini, mərhələni, qeydləri, satış məbləğini və bağlanma vaxtını saxlayın. | Eyni adlı iki müştəri qarışmasın. Eyni satış təkrar hesablanmasın. |
| 35, 57 | Əlaqə düymələrinə klikləri kanallar üzrə saxlayın. Bir ziyarətdə ilk əlaqə cəhdini bir dəfə sayın. | Üç klik bir əlaqə cəhdi olan ziyarət deməkdir. Klik zəngin baş tutmasını təsdiqləmir. |
| 54, 78 | Dəvəti, işçi sayını, bitmə vaxtını və hər əməliyyatın icazəsini yoxlayın. | İcazə ləğv ediləndə açıq səhifədən də məlumat dəyişmək mümkün olmasın. |
| 66, 67 | Reklam linkindən gələn ziyarəti sorğuya və satışa bağlayın. Xərci və gəliri eyni dövr üzrə bütün səhifələrdən hesablayın. | Eyni sorğu iki səhifədə gəlsə də gəlir bir dəfə hesablansın. |
| 70 | Mağaza proqramından qiymətləri alın. Biznes və məhsul kodunu birlikdə yoxlayın. Dəyişiklikdən əvvəl və sonra qiyməti qeyd edin. | Eyni kodlu başqa biznesin elanı dəyişməsin. Təkraredilən və tanınmayan kodları geri qaytarın. Excel sınağı real qiyməti dəyişmir. |

## P1 · Mövcud imkanlar üçün inteqrasiya yoxlaması

- **16, 30, 31** — İzləməni ikinci cihazda, QR kodu canlı ünvanda yoxlayın. Şəxsi kartı yalnız icazəli şəxs ala bilsin. Ləğv edilmiş əməkdaş kartının keçidini yoxlayın.
- **28, 39, 41** — Kampaniya, bloq və vakansiyanın düzgün biznesə aid olduğunu yoxlayın. Müddəti bitən elanları aktiv siyahıdan çıxarın.

## P2 · Təqvim, sifariş və satış

Brauzerdə sınaq üçün 19 imkan var. Real ödəniş, daimi saxlanma və cihazlar arasında yenilənmə üçün aşağıdakı işlər lazımdır. Hər əməliyyatda istifadəçinin biznesə aidiyyətini, səlahiyyətini və paketini serverdə yoxlayın.

| № | Serverdə görüləcək iş | Necə yoxlayaq? |
|---|---|---|
| 24, 25, 27 | Sertifikatları, nailiyyətləri və PDF sənədlərini biznes üzrə saxlayın. Faylı qəbul edəndə məzmununu, yükləyəndə icazəni yoxlayın. Son gün bitən kimi sertifikatı gizlədin. | Vaxtı bitmiş sertifikat sahibinə görünsün. Müştəri siyahıdan və köhnə keçiddən sənədi aça bilməsin. |
| 29 | Endirim kodunun faizini, bitmə vaxtını və istifadə sayını sifarişlə birlikdə yoxlayıb saxlayın. | Son endirimdən iki nəfər eyni vaxtda istifadə edəndə yalnız biri keçsin. Sifariş ləğv ediləndə bir istifadə geri qayıtsın. |
| 42 | Profil və elan mətnlərini dil üzrə saxlayın. Boş hissələri Azərbaycan dilindəki mətnlə doldurun. | İngiliscə başlıq əlavə edib başqa cihazdan açın. Digər dillər dəyişməsin. |
| 49 | Həftəlik saatları və xüsusi tarixləri Bakı vaxtı ilə saxlayın. `work_schedule.days` həftəlik qrafikdir. `exceptions` tarix üzrə onu əvəz edir. Boş siyahı istirahət günüdür. | Saat 18-də bağlanan biznesdə 17:30-dan bir saatlıq görüşü qəbul etməyin. Fasiləni, gecə növbəsini və bayram gününü də yoxlayın. |
| 50, 51, 52, 53 | Müştərini, filialı, əməkdaşı, görüşü, qrupdakı yerləri və ya masanı bir sifarişə bağlayın. Hər sorğunu bir dəfə işləyin. Statusu və tarixçəni saxlayın. | Son yeri iki cihazdan tutmağa çalışın. Biri təsdiqlənsin. Ləğv ediləndə yer yalnız bir dəfə açılsın. |
| 56, 68 | Xidmətin tamamlandığı, məhsulun satıldığı və pulun geri qaytarıldığı tarixləri ayrı saxlayın. Filialın sabit nömrəsini istifadə edin. Ekran, Excel və PDF eyni dövrü və filialı göstərsin. | 21,40 ₼ satışdan 3,40 ₼ qaytarıldıqda 18 ₼ qalsın. Sabah qaytarılıbsa, bugünkü satış dəyişməsin, sabahın hesabatından 3,40 ₼ çıxılsın. |
| 59, 60 | Excel sətirlərini, kateqoriyanın tələb etdiyi məlumatları və elan limitini yoxlayın. Təsdiqdən sonra elan yaradın. Toplu dəyişiklikdə yalnız seçilmiş və sonradan dəyişməyən məhsulları yeniləyin. | Təkrar kodu, çatışmayan sahəni və köhnə qiyməti sətir nömrəsi ilə bildirin. Başqa biznesə aid məhsul dəyişməsin. |
| 61, 62, 63 | Səbəti müştəriyə bağlayın. Qiyməti və qalığı yenidən hesablayın. Bankın cavabını yoxlayın. Satış, anbardan çıxma, pulun və məhsulun geri qaytarılması bir dəfə qeydə alınsın. | Bank imtinasında qalıq dəyişməsin. Təkrar təsdiq və qaytarma qalığı ikinci dəfə dəyişməsin. Reklam balansı olduğu kimi qalsın. |
| 64 | PDF kataloq üçün sahibkarın seçdiyi məhsulların aktual qiymətini, qalığını və icazəli şəklini qaytarın. | Axtarışdan və ya seçimdən kənar məhsul, eləcə də qalıqsız məhsul PDF-ə düşməsin. |
| 69 | Yalnız Premium və Enterprise üçün biznesiniz.axtar.az formatında ünvan verin. Adı həm müraciətdə, həm təsdiq anında yoxlayın. Bir adı yalnız bir biznesə ayırın. | Eyni ada iki müraciət gələrsə yalnız biri təsdiqlənsin. Redaktə təsdiqlənənədək əvvəlki ünvan işləsin. Paket bitəndə əsas profil linki qalsın. Mövcud sayt linki yalnız əlaqə üçündür. |

### P2 · Komanda qərarı

**58 · Növbədə üstünlük.** Əvvəl dəstək rəhbəri növbəni, iş saatlarını və ilk cavab müddətini təsdiqləsin. Serverdə kritik halları əvvəl ayırın. Eyni vaciblikdə paketə, sonra ən köhnə müraciətə üstünlük verin. Sahibkara yalnız öz sorğularını və növbə yerini göstərin. Razılaşma olmadan müştəriyə vaxt vədi göstərməyin.

## P3 · Müqayisə, hesabat, məlumat mübadiləsi və profil

Bunlar frontend sınaqlarıdır. Canlı məlumatı, biznesin aktiv paketini və əməliyyatı edən şəxsin səlahiyyətini serverdə yoxlayın. 71–74 Premium-dan, 75–77 və 79–81 Enterprise-dan başlayır. 78-ci funksiyanın işi P1-dədir.

| № | Serverdə görüləcək iş | Necə yoxlayaq? |
|---|---|---|
| 71 | Eyni sahə, bölgə və dövr üzrə fərqli biznesləri seçin. Öz biznesini çıxın. Əlaqəyə ən azı bir klik olan ziyarətləri bütün ziyarətlərə bölün. Digər bizneslərin məlumatını ayrı-ayrılıqda göndərməyin. | Eyni ziyarətdə üç klik bir cəhddir. Sınaqda 5-dən az biznes olduqda müqayisə görünmür. Həddi buraxılışdan əvvəl təsdiqləyin. |
| 72 | Eyni növ, model, il və vəziyyətə uyğun aktiv elanları tapın. Sahibkarın bütün elanlarını və təkrar kodları çıxın. Sayı, qiymət aralığını və medianı qaytarın. | Eyni qiymətli iki ayrı elan sayılsın. Bir elanın təkrarı sayılmasın. Sınaq həddi 5 elandır. |
| 73 | Təsdiqlənmiş e-poçtu, filialı, hesabatın növünü, formatını və Bakı vaxtı ilə cədvəli saxlayın. Göndərişdən əvvəl icazəni və paketi yoxlayın. | Həftəlik faylda əvvəlki tam həftə olsun. Dayandırılanda məktub getməsin. Eyni dövrün faylı iki dəfə göndərilməsin. |
| 75 | Sahələrin uyğunluğunu hər biznes və mənbə üçün ayrıca saxlayın. Məhsul kodunu, qiyməti, təsdiqi, sahibini və elan limitini yoxlayın. | Eyni faylı təkrar yükləyəndə ikinci məhsul yaranmasın. Təsdiq sütunu yoxdursa əməliyyatı dayandırın. |
| 76 | Anbar qalığını məhsul kodu və son dəyişiklik vaxtı ilə qoruyun. Satış, geri qaytarma və müraciətə sabit nömrə verin. Yalnız çatmayanları təkrar göndərin. | Satışdan əvvəlki fayl qalığı geri artırmasın. Sınaqda vaxt sahəsi `yenilenib` adlanır. Serverdə mənbənin versiyasını təsdiqləyin. |
| 77 | Enterprise üçün rəngi, loqonu və örtüyü biznesə bağlayın. Rəngi yalnız `#RRGGBB` formatında qəbul edin. Təsdiqdən sonra başqa cihazlarda da göstərin. | Rəng dəyişəndə örtük və loqo itməsin. Açıq rəngdə yazı oxunsun. Paket bitəndə standart görünüşə qayıdın. |

### P3 · Komanda ilə razılaşdırılan dəstək xidmətləri

Sınaqda sahibkar və dəstək əməkdaşı eyni ekrandan istifadə edir. Real sistemdə menecer təyinatı, cavab, bağlama, müddətlərin dəyişməsi və kritik statusun təsdiqi yalnız səlahiyyətli əməkdaşlara açıq olsun. Əməliyyatları vaxtı və müəllifi ilə saxlayın.

| № | Komandanın qərarı və server işi | Necə yoxlayaq? |
|---|---|---|
| 74 | Biznes və elan üzrə gündəlik baxışları və uyğun qiymət sorğularını serverdə toplayın. Premium-dan başlayaraq sahibkara 30 günlük hesabat, bütün açıq cavabsız sorğuları və məsləhət üçün müraciət imkanı verin. | Köhnə tarixsiz baxışları son aya qatmayın. Eyni biznesin digər elanı üzrə sorğu səhv elana yazılmasın. Cavabdan sonra tövsiyə yenilənsin. |
| 79 | Ayrıca hazırlanmış forma və proqram bağlantılarında nasazlıqlara kimin baxacağını müəyyən edin. Müraciəti sahibkarın sifarişinə və məsul işçiyə bağlayın. | Başqa biznesin sifarişinə müraciət açıla bilməsin. |
| 80 | Məsul meneceri və onu əvəz edən şəxsi təyin edin. Təyinatı və dəyişiklikləri tarixçədə saxlayın. | Menecer dəyişəndə müraciətlər və əvvəlki cavablar itməsin. |
| 81 | Müqavilədə ilk cavab və həll vaxtını ayrıca müəyyən edin. İş saatlarını, bayramları və gecikmədə kimə xəbər veriləcəyini razılaşdırın. Server vaxtı ilə ölçün. | İlk cavab vaxtında, həll gec olduqda iki fərqli nəticə görünsün. Sınaqda seçilən saatlar müqaviləyə yazılmasın. |
