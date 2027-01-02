# Elan yerləşdirmə və ödənişli xidmətlər

Yerli `vusal` versiyası üçün yoxlama qeydləri. Real ödəniş və canlı server dəyişikliyi edilməyib.

## Buraxılışdan əvvəl

1. Paneldə `2027_01_01_100000_listing_checkout`, `2027_01_01_100100_listing_tariffs`, sonra `2027_01_02_100000_listing_promotions` miqrasiyalarını yoxlayın. Mövcud tariflərlə ziddiyyəti həll edin. Əvvəlki ödənişlərdən təsdiq gözləyənləri ayrıca yoxlayın. Yeni təsdiq axını `promotion_plan` tələb edir.
2. API-ni, sonra frontendi eyni versiyada buraxın. `schedule:run` hər dəqiqə işləməlidir. `listing-bumps` üçün gecikməni və xətaları izləyin.
3. Sınaq mühitində provayderin uğurlu, uğursuz və təkrar ödəniş bildirişlərini yoxlayın. Yerli sınaqda bank cavabı imitasiya olunub. Məbləğlər qəpiklə hesablanır.
4. Elan verən şəxs şərtlərin qısa xülasəsini elə formanın üzərində açır. Tam mətn paneldəki `/page/qaydalar` səhifəsindən gəlir. Xülasəni və tam qaydaları buraxılışdan əvvəl birlikdə nəzərdən keçirin. Qəbulun versiyası və vaxtı bazada ayrıca saxlanmır.

## Keçidlər

| Hazırda | Satıcı nə alır | Nəticə |
|---|---|---|
| Təcili | VIP və ya Premium | Təcili öz vaxtına qədər qalır. Yeni xidmət ayrıca başlayır. |
| VIP və ya Premium | Təcili | Heç bir əvvəlki üstünlük itmir. Təcili bitəndə yalnız həmin nişan silinir. |
| VIP | Premium | Premium dərhal başlayır. Üst-üstə düşən VIP vaxtının ödənmiş dəyəri yeni ödənişdən çıxılır. Daha uzun VIP qalığı Premium bitəndə davam edir. |
| Premium | VIP | Eyni vaxt üçün VIP yenidən satılmır. Mövcud Premium və qalan VIP bitəndən sonra başlama tarixi təklif edilir. |
| Aktiv xidmət | Həmin xidmət | Bitmə tarixinə yeni müddət əlavə edilir. Əvvəlki bonus cədvəli yenidən başlamır. |
| İstənilən | Əlavə irəli çəkmə | Əvvəlcə mövcud bonuslar göstərilir. Yalnız əlavə say üçün ödəniş alınır. Eyni vaxta düşən iki irəlilətmə ayrı vaxtlara keçirilir. |

## Avtomatik irəli çəkmə

- Təcili öz nişanı və bölməsi ilə seçilir. Gündəlik bonus yoxdur.
- VIP aktivləşəndə və hər 24 saatdan bir irəli çəkilir. 7 gündə 7 dəfə.
- Premium ana səhifədə Premium və VIP, uyğun axtarışlarda VIP bölməsinə düşür. Aktivləşəndə və hər 12 saatdan bir irəli çəkilir. 7 gündə 14 dəfə. VIP bonusu ikinci dəfə hesablanmır.
- Ayrı «İrəli çək» gündə 3 dəfədir. VIP və Premium alanlara eyni müddətdə gündə 3 dəfəyə çatmaq üçün yalnız çatışmayan say hesablanır. Xidmət bitdiyi anda son dəfə təkrar tətbiq olunmur.
- Pilotda satıcı başına əlavə əlaqə sayını, adi elanların baxış payını və eyni elanın təkrar göstərilməsini ölçün. Premium gündə iki dəfə sınaq təklifidir.

## Proqramçı üçün qəbul meyarları

1. Təcili, VIP, Premium və irəlilətmə vaxtlarını müstəqil saxlayın. Satıcıya əvvəlki və yeni bitmə tarixini, qalan dəyəri, endirimi və ödəniləcək yekunu təsdiqdən əvvəl göstərin.
2. Hər alış üzrə ödənmiş qəpiyi, müddəti və artıq əvəzləşdirilmiş hissəni saxlayın. VIP qalığını faktiki ödənmiş qiymət əsasında vaxt nisbəti ilə hesablayın. Biznes endirimini iki dəfə çıxmayın. Qalıq yeni qiymətdən çoxdursa, istifadə edilməyən hissəni saxlayın.
3. Ödəniş uğursuz olduqda əvvəlki xidmətlər dəyişməsin. Təkrar bank bildirişi ikinci ödəniş, ikiqat bonus və ya müddət yaratmasın. Elan yoxlamadadırsa, reklam dərc ediləndə başlasın.
4. İrəlilətmə anını ayrıca saxlayın. Yaradılma tarixi dəyişməsin. Ana səhifədə və «Ən yenilər»də eyni vaxtla sıralayın. Qiymət və uyğunluq üzrə seçimə hörmət edin. Elanın aktivlik müddəti ödənmiş reklamın sonunadək çatsın.
5. Desktop və mobildə «Təcili → VIP → Premium», təkrar alış, geri keçid, müxtəlif bitmə tarixləri, paralel bonuslar və uğursuz ödənişi yoxlayın. Pullu xidmətin vaxtı bitəndə digər aktiv xidmətlər qalmalıdır.
