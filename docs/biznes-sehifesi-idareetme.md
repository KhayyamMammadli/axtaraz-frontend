# Biznes səhifəsi necə idarə olunur

## Hazırkı imkanlar

- Yaratma və redaktə formalarında «Fəaliyyət sahələri» yeganə seçimdir. İlk sahə əsas olur. Kartda yalnız əsas sahənin adı göstərilir. Həm yaratma, həm redaktə formasında uyğun bölmələr avtomatik müəyyənləşir. «Elanlar» bağlansa belə, müstəqil bölmələr, məsələn, «Üzvlük» və «Tədbirlər» qalır. Ulduz əsas sahəni dəyişir. Digər sahələr ayrıca silinə bilir.
- Profilin «Sahələr və portfolio» düyməsi və «Redaktə et» forması eyni məlumatı açır. «Bizneslərim» və profil üzərindən açılan redaktor «Biznes yerləşdir» ilə eyni formadan istifadə edir. Yaratmada paket və ödəniş seçilir. Redaktədə mövcud paket qalır.
- Portfolio üçün müştəri, layihə və görülən iş daxil olunur. Müddət və nəticə istəyə bağlıdır. Sahibkar layihəni dəyişə və silə bilər. Müştərinin adı üçün razılıq alınmalıdır.
- «Menyunu idarə et» bölmələrin görünüşünü və sırasını, «Vitrini idarə et» isə ana səhifədəki blokları və seçilmiş elanları idarə edir. Bu iki seçim bir-birindən müstəqildir.
- 28 əsas kateqoriya və 139 son seçim 166 unikal kataloq qeydinə uyğundur. 28-ci əsas kateqoriya həm də son seçimdir. 33 ixtisaslaşmış şablon və ümumi görünüş var. Eyni şablonda bir neçə kateqoriya seçilə bilər. Kataloq yenilənəndə yeni ID-ləri sector-catalog.ts ilə tutuşdurun.

Sahibkar ayrıca şablon seçmir. Yeni biznes üçün serverin qəbul etdiyi standart tərtibat göndərilir. Redaktədə əvvəlki görünüş saxlanır. Fəaliyyət sahələri menyunu müəyyən edir. Səhifənin tərtibatı və menyu ayrı saxlanır.

## Dəyişiklikləri saxlamaq

Sahibkar «Dəyişiklikləri yoxla» düyməsi ilə təsdiqə göndəriləcək və brauzerdə qalacaq məlumatları ayrı görür. Geri qayıdanda saxlanmamış dəyişikliklər barədə xəbərdarlıq edilir. Yeni sahələr eyni hesab və biznes üçün həmin brauzerdə yenidən açılır. Şəkilli qaralama IndexedDB-də, vitrin və menyu seçimləri localStorage-da saxlanır. Brauzer məlumatları silinsə, yerli dəyişikliklər itir. İctimai profil üçün serverdə təsdiqlənmiş versiya əsasdır.

## Hansı məlumat haradan gəlir

| Məlumat | İndi | Növbəti iş |
|---|---|---|
| Ad, sloqan, haqqımızda, telefon, iş günləri, aktiv menyu keçidləri, paketə uyğun Instagram, Facebook, YouTube, Telegram və X | Mövcud redaktə və təsdiq prosesi | İki redaktə girişində eyni hüquqları və məlumatları qaytarın |
| Əsas kataloq kateqoriyası | Yeni biznes üçün əsas sahənin aid olduğu üst kateqoriya avtomatik göndərilir. Redaktədə dəyişiklik hazırda yerli qalır | Əsas sahə dəyişəndə təsdiqdən sonra kateqoriyanı və kartı birlikdə yeniləyin |
| Əsas və əlavə fəaliyyətlər, menyu və vitrin | Sahibkarın cari brauzerində | Biznesə görə saxlayın, bütün cihazlarda eyni versiyanı açın |
| Portfolio və tərəfdaşlar | Layihə düzəlişləri brauzerdədir. Təsdiqli loqo və istinadlar ayrıca qorunur | Layihə, tərəfdaş, loqo, razılıq və mənbə üçün əlavə etmə, yeniləmə və silməni təsdiqə bağlayın |
| Loqo, örtük, qalereya, ünvan, xəritə, sayt, e-poçt, saatlar | Hər iki formada var. Şəkillər və ünvan yaradılarkən ötürülür. Redaktədə bu sətirdəki dəyişikliklər brauzerdə qalır | Yaratma və redaktədə eyni məlumatları qəbul edin, qalereyada sıra, silmə və əvəzləməni də saxlayın |
| Şəhər, metro, subdomen | Yaratma zamanı serverə ötürülür. Redaktədə qaralama kimi qalır | Dəyişən subdomenin unikallığını yoxlayın və digər sahələrlə birgə təsdiqə alın |
| WhatsApp, əlavə nömrələr, TikTok, LinkedIn, çatdırılma və kredit | Brauzerdə saxlanır | Məlumatı hər iki formada qəbul edin. Əlavə telefonları yayımdan əvvəl təsdiqləyin |
| Komanda, filiallar, tədbirlər, qrup cədvəli | Hər iki formada əlavə etmə, dəyişmə, silmə və yerli önbaxış var | Şəxs razılığını, filial ünvanını və tarixləri yoxlayın. Keçmiş tədbir və qrupları gizlədin |
| Elan, endirim, bloq | Öz mənbəyindən gəlir | Profil redaktorundan müvafiq idarəetmə səhifəsinə keçid və geri dönüş verin. Eyni elanı təkrar yaratmayın |
| Rəylər, baxışlar, təsdiq nişanı | Müştəri və sistem məlumatıdır | Sahibkar rəyə cavab verə bilər. Başqasının rəyini, reytinqi və baxış sayını dəyişə bilməz |

## Fəaliyyət sahələri üçün proqramçıya

1. Yaratma və redaktədə sıralanmış `activity_areas` siyahısını qəbul edin. Birinci sahə əsasdır. Nümunə olaraq `[94, "consulting", 79]` təlim, konsaltinq və mənzillər deməkdir. Kataloq ID-ləri rəqəm, ayrıca fəaliyyətlər mətn açarıdır. İcazəli dəyərlər `sector-selection.ts` faylında, uyğunluqlar `business-areas.ts` faylındadır.
2. İlk sahəyə uyğun `category_id` dəyərini serverdə yoxlayın. Təlim üçün 4, mənzillər üçün 3 olmalıdır. İki sahə eyni üst kateqoriyaya düşsə də, hər ikisini saxlayın.
3. Hazırda forma yaradılarkən yalnız `category_id` göndərir. Server siyahını qəbul etməyə hazır olanda hər iki sorğuya `activity_areas` əlavə edin. Təsdiqlənmiş siyahını profil, «Bizneslərim», ümumi bizneslər və axtarış cavablarında eyni sıra ilə qaytarın.
4. Axtarış indeksinə bütün təsdiqlənmiş sahələri və üst kateqoriyaları daxil edin. Biznes bir neçə sahəyə uyğun gəlsə də, nəticədə bir dəfə çıxsın. Qaralamalar ictimai axtarışa düşməsin.

## Serverə qoşulma

1. Yaratma və redaktədə eyni sahə adlarını işlədin. Fəaliyyətin şablon açarını və kateqoriya ID-sini ayrı saxlayın. Eyni kateqoriyanı iki dəfə qəbul etməyin. Əsas sahə yalnız bir dənə olsun.
2. Sahibkarı və səlahiyyətli nümayəndəni serverdə yoxlayın. Elan və şəkillərin həmin biznesə aid olduğunu təsdiqləyin. Brauzerdəki məlumatı birbaşa yayımlamayın.
3. Düzəlişi qaralama kimi saxlayın. Təsdiqədək ziyarətçi əvvəlki versiyanı görsün. Təsdiqdən sonra profil, kart və axtarış eyni məlumatı alsın. İki cihazda paralel dəyişiklik olarsa əvvəlki versiyanı səssizcə əvəz etməyin.
4. Yoxlama üçün iki fərqli sahibkar, bir qonaq və iki brauzer istifadə edin. Yaratma, yenidən açma, redaktə, ləğv, təsdiq və silməni ayrıca sınayın.
