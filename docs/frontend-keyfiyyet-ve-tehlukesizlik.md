# Axtar.az frontend yoxlaması

Yoxlama yerli `vusal` iş qovluğunda aparılıb. Müqayisə üçün bu yoxlamanın əvvəlindəki, əvvəlki dəyişikliklər daxil olan nüsxə götürülüb. Backend, API marşrutları, CSS və paket versiyaları dəyişdirilməyib.

## Nə yoxlanıldı

`app`, `components` və `features` daxilində testlər, tip bəyannamələri və API marşrutları çıxılmaqla əvvəl 606, sonda 610 TypeScript faylı avtomatik təhlil edildi. Agentlər hesab, ödəniş, axtarış, filtr, elan və bloq üzrə işlədilər. Ümumi komponentlər, biznes səhifələri və xarici keçidlər də ayrıca nəzərdən keçirildi.

| Sahə | Nəticə |
| --- | --- |
| Hesab, mesajlar və ödəniş | Hesab dəyişəndə köhnə sessiyanın cavabları nəzərə alınmır. Gecikdirilmiş elan silmə ləğv edilir. Dörd dialoqda açılış və səhifənin sürüşdürülməsi eyni qayda ilə idarə olunur. |
| Elan, biznes və bloq | Mətn sahələri üçün ortaq kod yaradıldı. Elan qaralamasının sahələri və koordinatları yoxlanır. Bloq şəkilləri təkrar yükləmədə sırasını saxlayır. |
| Fayllar | Yükləmə sessiyası hesaba bağlandı. Köhnə hesabın faylları yeni hesabın növbəsində istifadə edilmir. |
| Axtarış və Seçilmişlər | Təkrarlanan filtr parametrləri bir keçiddə oxunur. Gecikmiş say cavabları nəzərə alınmır. Tarixçə, kolleksiya və qiymət izləmə məlumatları oxunanda yoxlanır. |
| Keçidlər və məzmun | Reklam, bildiriş, ödəniş, avatar, portfolio və video ünvanlarının yoxlanması gücləndirildi. Dörd HTML yerləşdirmə nöqtəsi və üç iframe nəzərdən keçirildi. |

## Yoxlama nəticələri

- 49 frontend faylı dəyişdi. Bunlardan 10-u test faylıdır.
- Boşluqlar çıxıldıqdan sonra 160 simvoldan uzun, tam eyni funksiya gövdələrinin sayı 3 qrupdan 0-a düşdü. Bu ölçü eyni məntiqlə fərqli yazılmış kodu aşkar etmir.
- 913 test keçdi, buraxılan test olmadı. `npm audit` paket kilidi üzrə məlum zəiflik göstərmədi.
- Ayrı mühitdə `npm run build` uğurla bitdi. Telefon nömrəsinin göstərilməsi üçün sınaq dəyəri istifadə olundu. Müvəqqəti qovluqda bir neçə paket kilidi olduğuna görə Next.js kök qovluq xəbərdarlığı verdi.
- Biznes adı və e-poçt sahələri həm mobil, həm desktop ölçüsündə dolduruldu. Yeniləmədən sonra hər iki dəyər qaralamadan bərpa olundu.
- `npm run typecheck` və `git diff --check` uğurla keçdi. Yığımda istifadə edilən 49 fayl iş qovluğundakı versiya ilə eynidir.

## Brauzerdə müqayisə

Chrome-da 390 × 844 və 1380 × 920 ölçülərində qonaq kimi yoxlanıldı. Ana səhifə, biznes tanıtımı, Birlik profili, biznes siyahısı, biznes yaratma forması, elan yerləşdirmə, Toyota axtarışı, Seçilmişlər, bloqlar, giriş, mesajlar və qeydiyyat açıldı.

Test mühitində xarici resurslar bloklandı. Qonaq sessiyası və POST cavabları imitasiya edildi. Animasiya və keçidlər dayandırıldı, mobil düymədəki hərəkətli hissəciklər piksel müqayisəsindən çıxarıldı. Ekrana sığan hissələr yoxlanıldı.

24 görünüşün hamısı HTTP 200 ilə açıldı, brauzerdə JavaScript xətası qeydə alınmadı. İlk sabitləşdirilmiş müqayisədə 20 görüntü tam eyni idi. Qalan dörd mobil səhifə yüklənmə tamamlanandan sonra yenidən yoxlanıldı. Nəticədə 23 görüntü tam eyni oldu. Mobil ana səhifədə biznes kartının yuxarı kənarında bir piksel fərqi qaldı. Başlıqlar, keçid və düymə sayları, səhifə eni uyğun gəldi.

## Server tərəfində təsdiqlənməli məqamlar

1. Hesab dəyişəndə server hər sorğuda elan, biznes, bloq və yüklənən fayl üzərində istifadəçinin səlahiyyətini yoxlamalıdır. Brauzerdə sorğunu dayandırmaq serverin artıq icra etdiyi əməliyyatı geri qaytarmır.
2. Ödəniş keçidlərində icazəli provayder domenlərini dəqiqləşdirin. Məbləği və ödənişin nəticəsini serverdə təsdiqləyin.
3. Yükləmələrdə faylın həqiqi növünü, ölçüsünü və sessiyanın sahibini serverdə yoxlayın. Telefon nömrəsinin açılmasına aid icazə və sorğu limitləri də serverdə tətbiq edilməlidir.

Bunlar inteqrasiya yoxlamalarıdır. Canlı ödəniş, SMS, real hesabla məlumat dəyişikliyi və server təhlükəsizliyi bu yoxlamaya daxil olmayıb.
