# Axtar.az · Elan forması, şəkillər və axtarış

2 yanvar 2027 · Buraxılışdan əvvəl vusal yoxlaması.

## Elanın təsdiqindən sonra bir ödəniş

API bütün tariflərdə `supports_bundle: true` qaytaranda bir neçə reklam xidməti seçmək olur. Köhnə API ilə bir xidmət seçilir. Xatırlatma 30 gün həmin brauzerdə saxlanır. Eyni müddətə Təcili, VIP və ya Premium, həmçinin İrəli çək seçilə bilər. Premium-a VIP daxildir. Server daxil olan irəli çəkmələri ikinci dəfə hesablamır.

Telefon elanı üçün 7 günlük Təcili, Premium və İrəli çək sınağında 11,67 ₼ hesablanıb. Şəxsi elan təsdiq edilmədən ödəniş açılmamalıdır. Təsdiqdən sonra bir əməliyyat və bir xərc qeydi yaranmalıdır. Sınaqda real kartdan pul tutulmayıb.

## «İrəli çək» niyə bağlıdır?

Frontendin GitHub main versiyası 83a9c10-dur. Canlı API və saytın /api/announcement-services keçidi yalnız urgent, vip və premium qaytarır. Üçündə də 1, 3, 7, 15, 30 gün üçün müvafiq olaraq 1, 5, 10, 14, 20 ₼ gəlir. Serverin main versiyasında bump növü icazəli siyahıda yoxdur. Yeni elan üçün xidmət əvvəlcədən seçilir, ödəniş təsdiqdən sonra edilir.

Buraxılış təsdiq olunanda bu iki dəyişikliyi birlikdə nəzərdən keçirin.

1. [Panel və tariflər](https://gitlab.com/search-project/panel-api.axtar.az/-/merge_requests/1). item_types üzrə dublikatları və mövcud qiymətləri yoxlayın. Ehtiyat nüsxə götürdükdən sonra listing_checkout, listing_tariffs və listing_promotions miqrasiyalarını ardıcıllıqla tətbiq edin. Tarif ziddiyyəti varsa, əvvəlcə razılaşdırın.
2. [Ödəniş API-si](https://gitlab.com/search-project/api.axtar.az/-/merge_requests/1). Yeni versiyada bump və bonus_per_day var. Planlaşdırıcının işlədiyini yoxlayın.
3. [Açıq API-də](https://api.axtar.az/payments/announcement-services) 4 xidmət, hərəsində 5 müddət və aşağıdakı qiymətləri yoxlayın. İrəli çəkmənin müddəti, sayğacı, biznes endirimi və əvvəlki sifarişlər üzrə hesablaşma da yoxlanmalıdır.

| Xidmət | 1 gün | 3 gün | 7 gün | 15 gün | 30 gün |
|---|---:|---:|---:|---:|---:|
| İrəli çək | 0,50 ₼ | 1 ₼ | 2 ₼ | 3 ₼ | 6 ₼ |
| Təcili | 1 ₼ | 2 ₼ | 3 ₼ | 5 ₼ | 8 ₼ |
| VIP | 2 ₼ | 3 ₼ | 4 ₼ | 7 ₼ | 10 ₼ |
| Premium | 3 ₼ | 5 ₼ | 8 ₼ | 14 ₼ | 20 ₼ |

Sınaq zamanı miqrasiya canlı qiymətlərin yerli surətində iki dəfə icra edilib. 20 unikal tarif alınıb. Pul tutulmayıb. Aşağıdakı işləri də eyni buraxılışda yoxlayın.

## Şəkillər

Canlıda 223, 224, 225 nömrəli elanların üç ölçüsü də 404 qaytarıb. Serverin özündə orijinalın və uğursuz işlər qovluğunun vəziyyəti məlum deyil. Bu nəticə orijinalın silindiyini sübut etmir.

1. Yeni kodla serverdə əvvəlcə yalnız yoxlama üçün `php artisan products:recover-images 223 224 225` işlədin. Növbədə gözləyən fayl varsa, consumer:product-images prosesini və jurnalını yoxlayın.
2. Bərpa mənbəyi varsa, ayrıca icazədən sonra həmin əmrin sonuna `--apply` əlavə edin. Min, middle və full şəkillərini saytdan açıb yoxlayın. Mənbə yoxdursa, ehtiyat nüsxə və ya yenidən yükləmə lazımdır. Orijinallar ictimai olmamalıdır.
3. Növbə proseslərini yeni kodla yenidən başladın. Yeni elan və redaktə üzərindən şəkilləri və oxuma icazələrini yoxlayın.

## Axtarış

API, panel və axtarış xidmətində eyni elan məlumatı indeksə yazılmalıdır. Əvvəl yeni indeksləmə kodunu hazırlayın. Məhsullar üçün `php artisan search:reindex --only=products`, sonra `php artisan search:reindex --only=products --check` icra edin. İndeks hazır olandan sonra yeni sorğuları aktivləşdirin. Canlı bazada axtarıla bilən sahələrin həqiqi siyahısını ayrıca tutuşdurun.

Yerli sınaqda 216 açıq elan, 24 sorğu, iki nəticə siyahısı və təkliflər yoxlanıb. Sahələrin searchable statusu açıq cavabda verilmədiyindən sınaqda açıq sahələr axtarıla bilən kimi qəbul olunub. 1 250 elanlıq ayrıca yoxlamada sonuncu elan şəhər filtri ilə tapılıb. Xidmət kəsiləndə cavab 503 olub. Bunlar canlı bazanın dəqiqlik faizi deyil.

## Forma

Çatdırılma haqqı ödənişli seçimdə tam enli ayrıca sətirdə açılır. Məbləğ boş qala bilər. 7.25 yazıldıqda önbaxışda 7,25 ₼ görünür. Ödənişsiz və ya çatdırılmasız seçimi əvvəlki məbləği silir. 320–1440 piksel aralığında 8 en yoxlanılıb. Sadə açar alternativi yalnız nümunədir.
