# Biznes baxışları · Proqramçıya

## Backenddə qalan iş

1. Biznes profili açıldıqda baxışı serverdə qeydə alın. Elanın açılışını ayrıca elan baxışı kimi sayın. Profil məlumatlarını oxuyan hər API sorğusunu yeni baxış saymayın.
2. Hər biznesin açıq profil cavabında iki ayrı rəqəm qaytarın. Bunu ID, qısa ünvan və subdomenlə açılan profillərə tətbiq edin. “Elanlar” menyusunun aktivliyi sayğaca təsir etməsin.

| Sahə | Nəyi göstərir |
| --- | --- |
| `profile_views` | Yalnız profilə baxış sayı |
| `products_views_sum` | Biznesin elanlarına baxışların cəmi. Profilə baxışlar bu rəqəmə daxil deyil. |

Təsdiqlənmiş sıfır üçün `0`, məlum olmayan dəyər üçün `null` qaytarın. Eyni elanı bir dəfə toplayın. Axtarış, çeşidləmə və səhifələmə cəmi dəyişməsin.

## Frontend birləşdiriləndə

`vusal`-da dəyişiklik `source/app/ownerships/[id]/page.tsx` səhifəsindədir. `main`-də profilin yüklənməsi `source/features/ownerships/business-page.tsx` faylına keçib. Birləşdirəndə həmin ümumi səhifədə də “Elanlar” bağlıdırsa `getOwnershipListingViews(business)` nəticəsini `BusinessProfile` komponentinə `listingViews` kimi ötürün. Elanları və əlaqə düymələrini bunun üçün aktivləşdirməyin.

## Qəbul yoxlaması

- Profilə 12, elanlara 47 baxış varsa, menyu açıq və bağlı olanda 59 görünməlidir.
- Elanı olmayan biznesdə profilə 12 baxış varsa, 12 görünməlidir.
- Profilin sayı məlum deyilsə, mövcud elan baxışları göstərilməlidir. Hər iki məlumat çatışmırsa, rəqəm əvəzinə “—” görünməlidir.
