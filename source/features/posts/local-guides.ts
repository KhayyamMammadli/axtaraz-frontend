import { guideIds } from "./guide-ids";
import type { BlogPost } from "./api";
import { localSamplesEnabled } from "../search/sample-access";

// Exact fixture identities only. An edited article or a different post with a short title must survive.
const fixtures = ["", "534545", "sadsad", "aaa111", "as-as", "wwwww1111", "asasasas", "asdsad"];
export function isDemoFixture(post: BlogPost) {
  return localSamplesEnabled() && post.id > 0 && fixtures[post.id] === post.slug
    && typeof post.slug === "string" && post.title === post.slug.replaceAll("-", " ");
}

const articles: BlogPost[] = [
  {
    id: guideIds.apartment, slug: "kiraye-menzile-baxis", title: "Kirayə mənzilə baxışda nəyi gözdən qaçırırıq?",
    category: "Daşınmaz əmlak", tags: ["kirayə", "mənzil", "Bakı"], created_at: "2026-12-16T06:00:00Z",
    localGuide: "apartment",
    short_description: "Elanın “metroya beş dəqiqə” vədini yoxlamaq üçün baxışa bir az tez gedin. Yolunuzu stansiyanın çıxışından başlayın.",
    description: `Binaya çatanadək neçə işıqforda gözlədiniz? Küçəni keçmək üçün yeraltı keçidə endinizmi? Axşam evə dönəndə eyni yolu piyada getmək sizə rahat olacaqmı? Telefonun xəritəsində bir-birinə yaxın görünən iki binanın gündəlik marşrutu xeyli fərqlənə bilər.

## Otağı öz əşyalarınızla təsəvvür edin

Mebel aparacaqsınızsa, ən iri əşyanın ölçülərini əvvəlcədən yazın. Məsələn, iş masası üçün pəncərə ilə dolab arasında 120 santimetr yer axtarırsınız. Divarı ölçəndən sonra dolabın qapısını da açın. Stulu çəkib oturmağa yer qaldığını yoxlayın.

Evdən işləyirsinizsə, masanı qoyacağınız yerdə bir dəqiqə sakit dayanın. Pəncərəni açıb bağlayın, küçədən gələn səsə qulaq asın. Həmin küncdə telefonla qısa bir zəng edin.

## Hansı əşyalar evdə qalacaq?

Şəkildəki soyuducu, paltaryuyan və yataq hazırkı kirayəçinin ola bilər. Hər otaqda qalacaq əşyaları ayrıca soruşun. Ev sahibinin razılığı ilə şəkillərini çəksəniz, axşam bir neçə mənzili müqayisə edəndə ünvanları qarışdırmazsınız.

## Baxışdan çıxanda bir cümlə yazın

“Nəsimi, metrodan 12 dəqiqə, masa yerləşir, paltaryuyan qalır, yatağı özüm gətirməliyəm.” Belə bir qeyd ertəsi gün yenidən zəng edəndə hansı sualın açıq qaldığını dərhal xatırladır.`,
  },
  {
    id: guideIds.photo, slug: "elan-ucun-telefon-sekilleri", title: "İşlənmiş telefonu satış üçün necə çəkməli?",
    category: "Elan məsləhətləri", tags: ["telefon", "foto", "satış"], created_at: "2026-12-15T07:00:00Z",
    localGuide: "photo",
    short_description: "Bir alıcı ekranın kənarını, digəri kamera şüşəsini soruşur. Beş kadrla hər ikisinin sualına əvvəlcədən cavab verə bilərsiniz.",
    description: `Telefonu açıq rəngli, naxışsız masaya qoyun. Pəncərədən gələn işıq yandan düşsün. Ekranda öz əksinizi görürsünüzsə, telefonu azca döndərin. Çəkiliş üçün başqa telefon götürmüsünüzsə, əvvəlcə onun kamerasının şüşəsini silin.

## İlk iki kadrda telefonu bütöv göstərin

Birinci şəkildə ön tərəf və dörd künc tam görünsün. Ekranı yandırıb bildirişləri bağlayın, sadə fon seçin. İkinci kadrı eyni yerdə, üzlüyü çıxarıb arxa tərəfdən çəkin. Alıcı iki şəklə baxanda telefonun rəngini və korpusun vəziyyətini anlaya bilsin.

## İşığı kənardan tutun

Üçüncü şəkildə kamera şüşəsinə, dördüncüdə şarj girişinə və alt künclərə yaxınlaşın. Kamera yaxın məsafədən bulanıq çəkirsə, bir qədər geri çəkilib ekranda aydın görünməsini istədiyiniz yerə toxunun.

Beşinci kadrı ən çox aşınmış hissəyə ayırın. İşığın bucağını dəyişəndə nazik cızıq daha aydın görünür. Mətndə yerini də yazın. Məsələn, “Sağ alt küncdə xırda cızıq var, sonuncu şəkildə görünür.”

## Fotoları kart ölçüsündə yoxlayın

Şəkilləri telefonda kiçildin. İlk fotoda cihaz hələ də seçilirmi? Arxa planda ünvan yazılmış qutu, şəxsi yazışma və ya sənəd görünürsə, onları kənara qoyub kadrı yenidən çəkin.`,
  },
  {
    id: guideIds.washer, slug: "paltaryuyan-ucun-olculer", title: "Paltaryuyan maşın ayrılan yerə sığacaqmı?",
    category: "Məişət texnikası", tags: ["paltaryuyan", "ölçü", "çatdırılma"], created_at: "2026-12-14T07:00:00Z",
    localGuide: "washer",
    short_description: "Maşının eni 60 sm, boşluğun eni isə 62 sm-dir. Sifarişdən əvvəl ruleti bir də qapıya, dəhlizə və tezgahın altına tutun.",
    description: `Yeni paltaryuyan axtaranda ilk sual çox vaxt neçə kiloqram paltar tutması olur. Kiçik hamamda isə seçimi bəzən bir neçə santimetr və qapağın açıldığı istiqamət həll edir.

## Boşluğu üç yerdən ölçün

Divarlar arasında məsafəni döşəmə səviyyəsində, ortada və yuxarıda ölçün. Ən kiçik rəqəmi qeyd edin. Aşağıda plintus, yuxarıda isə tezgahın kənarı yer tuta bilər. Hündürlüyü ölçəndə ruleti tezgahın alt səthinə qədər uzadın.

## Dərinliyə nələrin daxil olduğunu soruşun

Elanın mətnində “dərinlik 45 sm” yazılıbsa, satıcıdan bu ölçüyə qapağın çıxıntısının daxil olub-olmadığını soruşun. Modelin tam adını istəyin. Həmin model üçün istehsalçının göstərdiyi arxa və yan boşluqları da nəzərə alın.

Öndən yüklənən maşının qapağı açıq olanda qarşısında səbət üçün yer qalırmı? Üstdən yüklənən modeldə isə açılan qapağın rəfə dəyib-dəyməyəcəyini yoxlayın.

## Qapıdan keçəcəyi yolu da ölçün

Liftin qapısından hamama qədər ən dar yeri tapın. Qablaşdırılmış maşının ölçülərini satıcıdan öyrənin. Çatdırılmanı dəqiqləşdirəndə mərtəbəni, liftin ölçüsünü və dəhlizdəki dar döngəni əvvəlcədən bildirin. Ölçüləri bir mesajda toplasanız, eyni sualları hər satıcı üçün yenidən yazmağa ehtiyac qalmayacaq.`,
  },
  {
    id: guideIds.course, slug: "kurs-secimi-praktik-tapsiriq", title: "İki kurs arasında qalmısınızsa, son tapşırığı soruşun",
    category: "Təhsil", tags: ["kurs", "təlim", "Excel"], created_at: "2026-12-13T07:00:00Z",
    localGuide: "course",
    short_description: "Eyni mövzuları vəd edən iki proqramdan hansı sizə uyğundur? Bunu anlamaq üçün dərsin sonunda özünüz görə biləcəyiniz işi müəyyənləşdirin.",
    description: `Tutaq ki, hər cümə üç filialın satış cədvəllərini bir faylda birləşdirirsiniz. Sətirlər təkrarlanır, tarixlər fərqli yazılır, hesabat gecikir. Excel kursu axtaranda məhz bu işi nümunə kimi götürün.

## Məqsədi bir cümlə ilə yazın

“Üç ayrı cədvəldən təkrarlanan sətirləri çıxarıb hər filialın həftəlik satışını hesablamaq istəyirəm.” Bu cümləni hər iki təlim mərkəzinə göndərin. Proqramın hansı dərsində buna bənzər tapşırıq verildiyini soruşun.

## Tapşırığı kimin yerinə yetirdiyini öyrənin

Müəllimin ekranda həll etdiyi nümunəni izləmək üsulu anlamağa kömək edir. Sonra başqa bir faylı sərbəst işləyəndə hansı addımı buraxdığınızı görürsünüz. Təlimçidən əvvəlki qrup üçün hazırlanmış, şəxsi məlumat olmayan bir məşq nümunəsi istəyin.

Səhv nəticə aldıqda faylı kim yoxlayacaq? Düzəlişdən sonra işi yenidən göndərmək mümkündürmü? Cavabları kursun adı ilə yanaşı qeyd edin.

## Bir həftəni təqviminizdə sınayın

İki axşam dərsə vaxt ayıra bilirsinizsə, ev tapşırığı üçün də ayrıca bir saat seçin. İlk dərsdən əvvəl özünüzə kiçik bir sınaq cədvəli hazırlayın. Kursun sonunda həmin faylı yenidən açanda nəyi müstəqil bacardığınızı görəcəksiniz.`,
  },
];

const guides = articles.map(post => ({
  ...post, status: "active", ownership: { title: "Axtar.az" }, attachment: "/img/blog-book.svg",
}));

export function withLocalGuides(posts: BlogPost[]) {
  if (!localSamplesEnabled()) return posts;
  return [...guides, ...posts.filter(post => !isDemoFixture(post) && !guides.some(guide => guide.slug === post.slug))];
}

export function localGuideBySlug(slug: string) {
  return localSamplesEnabled() ? guides.find(post => post.slug === slug) : undefined;
}
