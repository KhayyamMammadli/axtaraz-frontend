# Axtar Plus və axtarışa abunə

Axtarışa abunəlik bütün elan kateqoriyalarında və kateqoriyasız mətn və filtr axtarışlarında işləyir. Axtar Plus qiymət tarixçəsi yalnız daşınmaz əmlak və minik avtomobilləri üçündür. Ödəniş tutulmur.

## Hazırda necə işləyir

- Brauzer abunəlikləri hesaba görə ayrıca saxlayır. Qonağın siyahısı ayrıdır. İzləmə yalnız həmin axtarış açıq olanda yüklənmiş nəticələri müqayisə edir.
- «Seçilmişlər» bölümündə qələmi seçin və ya abunəlik pəncərəsində «Filtrləri redaktə et» düyməsini basın. Filtrləri dəyişin. «Abunəliyi yenilə» əvvəlki seçimi əvəz edir. «Yeni abunəlik yarat» ilkin seçimi də saxlayır. «Ləğv et» şərtləri dəyişmir.
- Sıralama, səhifə və redaktə açarı axtarışın şərtlərinə daxil deyil. Şəkillə axtarış və məxfi məlumat ehtiva edən sorğular saxlanmır.
- Mövcud nəticələr yeni sayılmır. Yeniləmədə əvvəlki oxunmamış elanlardan yalnız yeni filtrə uyğun olanlar qalır. Yeni abunəlik oxunmamış nəticə olmadan başlayır.
- Müddət 5, 15, 30 gün və ya istifadəçi dayandırana qədər ola bilər. Yeniləmə və ayrıca yaratma bildiriş tezliyini və əvvəl seçilmiş bitmə vaxtını qoruyur. Fasilədə olan abunəlik yenilənəndə fasilədə qalır. Yeni yaradılmış abunəlik aktiv olur.

## Serverdə görüləcək işlər

1. Abunəliyə sabit identifikator verin və hər dəyişiklikdə hesab sahibini yoxlayın. İstifadəçinin axtarış mətnini, kateqoriyasını, bölgəsini, bütün filtr seçimlərini, bitmə vaxtını və bildiriş tezliyini hesabında saxlayın. Abunəni dəyişmək, dayandırmaq, davam etdirmək və silmək mümkün olsun.
2. Təsdiqlənmiş yeni elanları həmin filtrlərlə yoxlayın. Sorğuya uyğun yeni elan olduqda dərhal və ya gündəlik, həftəlik, aylıq toplu bildiriş göndərin. Eyni elanı təkrar göndərməyin. Nəticə olmayanda, fasilədə və müddət bitəndə bildiriş göndərməyin. Telefon, brauzer və e-poçt üçün ayrıca razılıq alın. Oxunma vəziyyətini cihazlar arasında sinxronlaşdırın.
3. Elan ilk dəfə yayılanda qiyməti qeyd edin. Sonrakı hər qiymət dəyişikliyində elanın sabit ID-sini, vaxtı, əvvəlki və yeni məbləği, valyutanı, satış və ya kirayə növünü, dəyişiklik edən hesabı saxlayın. Başlıq, keçid və ya baxış sayı dəyişəndə qiymət qeydi yaratmayın.
4. İzlənən elanın qiyməti enəndə istifadəçiyə xəbər verin. Elan silinəndə və ya satılanda izləməni dayandırın. Son elan qiymətini təsdiqlənmiş satış qiyməti kimi göstərməyin.
5. Adminə tam dəyişiklik jurnalını göstərin. Alıcı üçün ödənişi və Plus hüququnu serverdə yoxlayın. Tam tarixçəni yalnız icazəli hesaba qaytarın. Dəyişiklik edən şəxsin məlumatını alıcıya ötürməyin.
6. Frontend qoşulanda brauzerdəki müşahidələri və nümunə qiymətləri rəsmi tarixçəyə köçürməyin. Sınaq rejimindən real ödənişə keçid ayrıca təsdiqlənməlidir.

## Qəbul yoxlaması

- Toyota Camry üzrə 20 000–25 000 ₼ seçimini 20 000–30 000 ₼ ilə əvəz edin. Sonra ayrıca 20 000–35 000 ₼ seçimi yaradın. Siyahıda iki abunəlik olmalıdır. 32 000 ₼-lik yeni Camry yalnız ikinci seçimə düşməlidir.
- Eyni filtrlərin yenidən saxlanması əlavə qeyd yaratmasın. Başqa hesabın abunəliyini dəyişmək mümkün olmasın.
- İstifadəçi sayt bağlı olarkən uyğun yeni elan üçün bir bildiriş alır. Dayandırılmış abunəyə bildiriş getmir.
- Qiymət 180 000 ₼, 190 000 ₼ və 185 000 ₼ olduqda üç tarixli qeyd görünür. Son qiymət əvvəlki qiymətdən 5 000 ₼ aşağı, ilk qiymətdən 5 000 ₼ yuxarıdır.
- Adi hesabın sorğusuna tam ödənişli tarixçə və admin məlumatları daxil edilmir.
