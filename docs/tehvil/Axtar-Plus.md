# Axtar Plus və axtarışa abunə

İlk mərhələ daşınmaz əmlak və minik avtomobillərini əhatə edir. Sınaq görünüşü frontenddədir. Ödəniş tutulmur.

## Serverdə görüləcək işlər

1. İstifadəçinin axtarış mətnini, kateqoriyasını, bölgəsini, filtr seçimlərini və bildiriş tezliyini hesabında saxlayın. Abunəni dəyişmək, dayandırmaq, davam etdirmək və silmək mümkün olsun.
2. Təsdiqlənmiş yeni elanları həmin filtrlərlə yoxlayın. Sorğuya uyğun yeni elan olduqda dərhal və ya gündəlik, həftəlik, aylıq toplu bildiriş göndərin. Eyni elanı təkrar göndərməyin. Nəticə olmayanda bildiriş göndərməyin.
3. Elan ilk dəfə yayılanda qiyməti qeyd edin. Sonrakı hər qiymət dəyişikliyində elanın sabit ID-sini, vaxtı, əvvəlki və yeni məbləği, valyutanı, satış və ya kirayə növünü, dəyişiklik edən hesabı saxlayın. Başlıq, keçid və ya baxış sayı dəyişəndə qiymət qeydi yaratmayın.
4. İzlənən elanın qiyməti enəndə istifadəçiyə xəbər verin. Elan silinəndə və ya satılanda izləməni dayandırın. Son elan qiymətini təsdiqlənmiş satış qiyməti kimi göstərməyin.
5. Adminə tam dəyişiklik jurnalını göstərin. Alıcı üçün ödənişi və Plus hüququnu serverdə yoxlayın. Tam tarixçəni yalnız icazəli hesaba qaytarın. Dəyişiklik edən şəxsin məlumatını alıcıya ötürməyin.
6. Frontend qoşulanda brauzerdəki müşahidələri və nümunə qiymətləri rəsmi tarixçəyə köçürməyin. Sınaq rejimindən real ödənişə keçid ayrıca təsdiqlənməlidir.

## Qəbul yoxlaması

- İstifadəçi sayt bağlı olarkən uyğun yeni elan üçün bir bildiriş alır. Dayandırılmış abunəyə bildiriş getmir.
- Qiymət 180 000 ₼, 190 000 ₼ və 185 000 ₼ olduqda üç tarixli qeyd görünür. Son qiymət əvvəlki qiymətdən 5 000 ₼ aşağı, ilk qiymətdən 5 000 ₼ yuxarıdır.
- Adi hesabın sorğusuna tam ödənişli tarixçə və admin məlumatları daxil edilmir.
