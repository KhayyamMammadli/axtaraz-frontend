# Axtar.az · Elan formaları üçün backend tapşırıqları

Məqsəd hər elanın yaradılarkən seçilmiş filtrlərlə tapılması və redaktədə həmin seçimlərin olduğu kimi qalmasıdır. [139 forma üzrə cədvəldə](elan-filtr-auditi.md) hər kateqoriyanın ayrıca sahələri və çatışmayan məlumatları göstərilib.

## Əvvəl bunları düzəldin

1. **Satışda kirayə müddəti istəməyin.** Mənzillərdə (79) yalnız 69 = 3724, həyət evlərində (80) yalnız 76 = 3870 olanda 70-ci sahəni tələb edin. Elan kirayədən satışa keçiriləndə köhnə müddəti silin.
2. **Ünvanı hissələrə ayırın.** Şəhər, rayon, qəsəbə, metro və nişangahın hər biri öz kodu ilə saxlanılsın. Küçə və bina ayrıca mətn kimi qalsın. Şəhər və ya rayon dəyişəndə ona aid olmayan seçimləri təmizləyin. Hazırda rayon, qəsəbə və nişangah yerləşmə və ya ünvan mətninə yazılır.
3. **Boş cavabı “Xeyr” saymayın.** Vəziyyət (8), çatdırılma (9) və distant iş (144) sahələrində 0, 1 və boş cavabı fərqləndirin. Redaktədə 0 itməsin. Kateqoriyaya aid olmayan sahələri tələb etməyin.

## Sonra çatışmayan sahələri əlavə edin

4. **Əmlakda** mənzilin mərtəbəsi, binanın mərtəbə sayı, sənəd, çıxarış, təmir və əşya vəziyyətini ayrıca saxlayın. Həyət evində torpaq sahəsi və kommunal xətləri, qarajda satış və ya kirayəni və ölçüləri, ofisdə sahə, otaq sayı və mərtəbəni əlavə edin.
5. **Xüsusi sahəsi boş gələn 21 formanı tamamlayın.** Bunlar 18 xidmət bölməsi (90–92, 94, 95, 97–108, 110), qeydiyyat nişanları (60), qarajlar (83) və itmiş əşyalardır (116). Nişanın kodu, seriyası və rəqəmləri ayrı axtarıla bilsin.
6. **Qalan formaları cədvəl üzrə tamamlayın.** Hazırda 36 forma yalnız vəziyyət və çatdırılma qaytarır. Məhsula uyğun göstəriciləri ayrıca saxlayın. Məsələn, şinin ölçüsü və mövsümü, telefonun RAM-ı, vakansiyanın maaş dövrü və iş formatı. [Nəqliyyat və elektronika](audit-texnika.md) və [digər 25 kateqoriya](audit-kataloq.md) üzrə ayrıca qeydlərə baxın.
7. **Axtarışı eyni sahələrə bağlayın.** Yaratma, redaktə, elan səhifəsi və axtarış eyni kodlardan istifadə etsin. İndiki “Təsvirə xüsusiyyət əlavə et” köməkçisi müvəqqətidir. Təsvir bütövlükdə 200 simvoldur. Ayrı sahələr hazır olanda onların kodlarını frontendə verin. Köhnə elanlarda yalnız məlum dəyərləri köçürün və axtarış indeksini yeniləyin.

## Necə yoxlamaq lazımdır

Sınaq mühitində Bakı, Sabunçu, Bakıxanov seçib aylıq kirayə mənzil yaradın. Redaktədə seçimlər qalmalı, eyni filtrlərlə elan tapılmalıdır. Satışa keçirəndə müddət tələb edilməməli və elan aylıq kirayə nəticəsindən çıxmalıdır. Digər bölmələrdə də iki filtri birlikdə sınayın. Nəticə sayı ilə siyahı uyğun gəlməlidir.
