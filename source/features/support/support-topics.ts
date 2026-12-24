import type { SupportNode } from "./support-tree";

// Local topics are read-only. Only the selected titles go into a support ticket.
function topic(id: number, title: string, questions: [string, string][]): SupportNode {
  return {
    id, title, answer: "",
    children: questions.map(([title, answer], index) => ({
      id: id * 100 + index + 1, title, answer, children: [],
    })),
  };
}

export const supportTopics = [
  topic(1, "Elan yerləşdirmək və idarə etmək", [
    ["Elanı necə yerləşdirim?", "«Yeni» və ya «+» düyməsini basın. Elanın növünü və kateqoriyanı seçin, məlumatları doldurun. Önbaxışda şəkilləri, qiyməti və əlaqə məlumatlarını yoxlayıb elanı göndərin."],
    ["Elanım niyə görünmür?", "Kabinetdə «Elanlarım»ı açın. «İlkin yoxlanışda» olan elan hələ dərc edilməyib. «Düzəliş tələb olunur» bölməsindədirsə, göstərilən səbəbi yoxlayıb məlumatları yeniləyin."],
    ["Qiyməti necə dəyişim?", "«Elanlarım»da öz elanınızı açıb «Redaktə et»i seçin. Yeni qiyməti yazıb dəyişikliyi göndərin. Yoxlamanın nəticəsini həmin bölmədə izləyə bilərsiniz."],
  ]),
  topic(2, "Hesaba giriş və SMS", [
    ["Nömrəmlə artıq qeydiyyatdan keçmişəm", "Elan formasında mobil nömrənizi tam yazın. «Mövcud hesabla daxil ol»u seçib şifrənizi daxil edin. Elanı yenidən doldurmağa ehtiyac yoxdur."],
    ["SMS kodu gəlmədi", "Nömrənin düzgün yazıldığını və telefonun şəbəkəyə qoşulduğunu yoxlayın. Geri sayım bitəndə «Kodu yenidən göndər»i basın. Təsdiq kodunu heç kimlə paylaşmayın."],
    ["Şifrəmi unutmuşam", "Giriş formasında «Şifrəni unutmusunuz?» seçin. Qeydiyyat nömrənizi yazın və SMS kodu ilə təsdiqlədikdən sonra yeni şifrə təyin edin."],
  ]),
  topic(3, "Axtarış və seçilmişlər", [
    ["Son elanları harada tapım?", "Ana səhifədə «Seçilmiş bizneslər» bölməsindən aşağı enin. Elanların üstündəki sıradan «Son elanlar»ı seçin. Mobildə sıranı sola sürüşdürə bilərsiniz."],
    ["Axtardığım elan çıxmır", "Seçilmiş kateqoriyanı, bölgəni və qiymət aralığını yoxlayın. Filtrləri təmizləyib marka və ya model adı ilə yenidən axtarın. Nəticə dəyişmirsə, axtardığınız sözü operatora göndərin."],
    ["Elanı necə yadda saxlayım?", "Elan kartındakı ürək işarəsinə toxunun. Saxladığınız elanlara «Seçilmişlər»dən qayıda bilərsiniz. Siyahıdan çıxarmaq üçün ürəyə yenidən toxunun."],
  ]),
  topic(4, "Biznes səhifəsi", [
    ["Biznes səhifəsini necə yaradım?", "«Yeni» menyusundan «Biznes»i seçin. Paketləri müqayisə edin, uyğun paketi seçin və biznes məlumatlarını doldurub təsdiqə göndərin."],
    ["Nümunə səhifəyə necə baxım?", "Biznes yaratma səhifəsinin yuxarısında «Biznes nümunəsinə bax» keçidini açın. Nümunədən paket seçiminə geri qayıda bilərsiniz."],
    ["Biznesimdə nəyi dəyişə bilərəm?", "Biznesi idarə etdiyiniz hesaba daxil olun. «Bizneslərim»dən səhifənizi açıb «Redaktə et»i seçin. Dəyişiklikləri yoxlayıb təsdiqə göndərin."],
  ]),
  topic(5, "Satıcı ilə əlaqə və şikayət", [
    ["Satıcıya necə yazım?", "Elanı açın və «Mesaj yaz»ı seçin. Giriş tələb olunarsa, hesabınıza daxil olun. Yazışmanı «Mesajlar» bölməsində davam etdirə bilərsiniz."],
    ["Şübhəli elanı necə bildirim?", "Elandakı üç nöqtəni açıb «Şikayət et»i seçin. Səbəbi göstərin və problemi qısa təsvir edin. Lazım gələrsə, elanın linkini operatora göndərin."],
    ["Dəstəyə necə müraciət edim?", "«Operatora bağlan»ı seçin. Hesabınıza daxil olduqdan sonra müraciət formasında problemi təsvir edib göndərin. Cavabı «Mesajlar»ın dəstək bölməsində izləyə bilərsiniz."],
  ]),
];
