# Axtar.az üzrə proqramçıya dəstək verən agent üçün tapşırıq

Yerli `vusal` branch-ində `613eebc` dəyişikliklərinin mövcudluğunu yoxla. `docs/tehvil/Axtar-01-Frontend.docx` sənədindən hazır imkanları, `Axtar-02-Backend.docx` sənədindən serverdə yoxlanacaq işləri oxu. Abunəlik və qiymət tarixçəsi üçün `Axtar-Plus.md` faylına da bax.

## Sınaq ardıcıllığı

1. «Seçilmişlər»də 20 000–25 000 ₼ aralığındakı Toyota Camry abunəliyini aç. Qələmlə qiyməti 30 000 ₼-ə dəyiş və ləğv et. Əvvəlki seçim qalmalıdır.
2. Eyni dəyişikliyi «Abunəliyi yenilə» ilə saxla. Bir qeyd qalmalıdır. Yuxarı həddi 35 000 ₼-ə dəyişib «Yeni abunəlik yarat» düyməsini bas. İndi siyahıda iki ayrı qeyd olmalıdır. Eyni filtr dəstini ikinci dəfə yaratmaq mümkün olmamalıdır.
3. Filtrləri dəyişəndə mövcud nəticələrin yeni elan kimi işarələnmədiyini yoxla. 32 000 ₼-lik yeni Camry yalnız 35 000 ₼ həddinə uyğun gəlir. Fasilədə və ya müddəti bitmiş abunəliyə bildiriş gəlməməlidir.
4. Telefonlarda iki marka, 128 GB, 5G və qiymət həddi seç. Abunəliyi yenidən açanda hər şərtin qaldığını təsdiqlə. Kateqoriyasız açar söz axtarışını da yoxla.
5. Bloqda iki abzas arasına şəkil, qalereyaya başqa şəkil əlavə et. Mətn şəklini dəyişib siləndə qalereya dəyişməməlidir. Serverdə dərc və təkrar açılış ayrıca inteqrasiya yoxlamasıdır.
6. Desktop və mobil ölçülərdə nəticələri qeyd et. `source` qovluğunda `npm run typecheck` və `npm test` icra et. Hər boşluq üçün təkrar addımlarını, gözlənilən və faktiki nəticəni, hansı tərəfdə düzəliş lazım olduğunu yaz.

## İş sərhədləri

Abunəliklər hazırda brauzerdə saxlanır. Sınaq bildirişi real server çatdırılmasını təsdiqləmir. Backendə dəyişiklik, xarici göndəriş, real ödəniş, GitHub-a göndərmə, main-ə birləşdirmə və deploy bu yoxlamaya daxil deyil.
