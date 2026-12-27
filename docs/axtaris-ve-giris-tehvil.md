# Axtar.az · Axtarış və elan yerləşdirmə

İşçi branch `vusal`-dır. Bu mərhələdə yalnız frontend dəyişib. Canlı sayta göndərilməyib.

## Canlı axtarışda yoxlanmalı məsələ

Ana səhifədə olan üç elanı adı ilə axtaranda canlı xidmət uğurlu cavabda boş siyahı və sıfır say qaytardı. [JBL üçün nəticə səhifəsi](https://axtar.az/full-search?title=JBL+Flip+6) və [xidmətin cavabı](https://search.axtar.az/search/products?q=JBL+Flip+6) ilə təkrarlamaq olar. Yerli frontend açıq elanları da yoxladığı üçün bu nümunələri tapır. İndeksin niyə fərqli olduğunu server qeydləri ilə dəqiqləşdirmək lazımdır.

| Sorğu | Gözlənən elan |
| --- | --- |
| JBL Flip 6 | [93 · JBL Flip 6](https://axtar.az/ad/jbl-flip-6-portativ-dinamik-93) |
| Джбл Флип 6 | 93 |
| Bakıda JBL Flip 6 150-180 AZN | 93 · Bakı, 165 ₼. Aralıqdan kənar qiyməti və başqa şəhəri qəbul etmə. |
| Xbox Series X | [94 · Xbox Series X 1TB](https://axtar.az/ad/xbox-series-x-1tb-94). Konsol pultdan əvvəl gəlsin. |
| HP LaserJet | [121 · HP LaserJet Pro M404dn](https://axtar.az/ad/hp-laserjet-pro-m404dn-printer-121). Printer kartricdən əvvəl gəlsin. |

## Proqramçı üçün yoxlama sırası

1. Canlı frontend versiyasını və `BASE_URL`, `SEARCH_BASE_URL` ünvanlarını yoxla. Elan siyahısı ilə axtarış eyni mühitdən məlumat almalıdır.
2. 93, 94 və 121-in aktiv və açıq olduğunu, indeksə düşdüyünü yoxla. İndeksdə yoxdursa, sinxronlaşmanı bərpa et. Başlıq, təsvir, biznes, kateqoriya, şəhər və qiymət dəyişəndə məlumat yenilənsin. Gizlənən və silinən elan çıxarılsın.
3. Həm `/search/suggestions`, həm `/search/products` cavablarında model, şəhər və qiymət şərtlərini yoxla. Düzgün filtr və sıralama səhifələrə bölünmədən əvvəl tətbiq olunsun. Eyni sorğunun sayı ilə siyahısı uyğun gəlsin.
4. Böyük kataloqda bütün elanları telefona yükləmədən işləmək üçün serverdən qruplaşdırılmış nəticələr qaytar. Elan başlığı və təsviri, biznes adı və haqqında mətni, bloq başlığı və mətni üzrə ayrı nəticə və say ver. Yalnız açıq məzmunu qaytar. Sınaq məlumatlarını canlıda açma.
5. Qonaq üçün mövcud nömrə ilə təkrar qeydiyyatda sabit xəta kodunu frontend ilə razılaşdır. Real sınaq hesabında səhifədən çıxmadan giriş, yeni hesabda SMS, səhv şifrə və qaralamanın saxlanmasını yoxla. Brauzer sınağında giriş cavabları imitasiya olunub.
6. Çatbotda hazır cavablar var. İdarəetmə panelində nümunə variantları real mövzu və cavablarla əvəz et.

## Frontenddə necə yoxlanır

- Ana səhifədə «Aveo Academy», «Kirayə mənzilə baxış», «traktor» yaz. Uyğun biznes, bloq və elanı təklifdən aç. Konkret kateqoriya seçiləndə axtarış həmin bölmədə qalsın.
- Altı müxtəlif sorğudan sonra boş xanaya toxun. Son beş sorğu, aşağıda kateqoriyalar görünsün. Tarixçədən keçid filtrləri bərpa etsin. Brauzerdə saxlanma müddəti 30 gündür. Hesablar və qonaq ayrıdır.
- Müqayisə üçün canlı və yerli versiyada eyni sorğuları təkrarla. Yuxarıdakı beş nümunə bütün bazar üzrə dəqiqlik ölçüsü deyil.
