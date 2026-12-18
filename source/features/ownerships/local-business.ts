import { trainingPrograms } from "./training-programs";
import type { Ownership } from "./api";

// Local IDs are negative so they can never be used for a live account mutation.
export function localTrainingCenter(): Ownership | undefined {
  if (process.env.NODE_ENV !== "development") return;
  const assets = "https://tedu.az/static/tedu-assets-v2/centers/aveoacademy";
  const source = "https://aveoacademy.az/corporate-solutions/experiences";
  return {
    id: -1, title: "AveoAcademy", subdomain: "aveoacademy", status: "active", recommended: true, level: "premium",
    package: { id: null, title: "Premium", status: "active", ends_at: null },
    category: { id: -1, title: "Təlim mərkəzi" },
    active_menu_links: ["products", "about", "portfolio", "ratings", "contact"], products_count: trainingPrograms.length,
    slogan: "Təlim və konsaltinq xidmətləri",
    // https://tedu.az/centers/aveo-academy · Mərkəz haqqında · 16.12.2026
    description: [
      "AveoAcademy fərdlər və təşkilatlar üçün peşəkar təlim və konsaltinq xidmətləri göstərir. Canlı təlimlər və Self-Study proqramları beynəlxalq sertifikasiya imtahanlarına hazırlaşmağa, yeni bilik və bacarıqlar qazanmağa imkan verir.",
      "AveoAcademy-nin İntellektual Öyrənmə Sistemi hazırlıq prosesini və real imtahan şəraitini simulyasiya edən sınaqları bir mühitdə birləşdirir. Korporativ təlimlər komandanın ehtiyaclarına uyğun hazırlanır. Nəticələr təlimdən əvvəl və sonra aparılan qiymətləndirmələr əsasında ölçülür.",
      "Konsaltinq xidmətləri mövcud biznesin təhlilini və onun ehtiyaclarına uyğun həllərin müəyyənləşdirilməsini əhatə edir. Yeni biznes təşəbbüsləri üçün ilkin təhlil aparılır, strategiya və yol xəritəsi hazırlanır.",
    ].join("\n\n"),
    socials: {
      instagram: "https://www.instagram.com/aveo_academy/",
      facebook: "https://www.facebook.com/profile.php?id=100054352848214",
      linkedin: "https://az.linkedin.com/company/aveoacademy",
      tiktok: "https://www.tiktok.com/@aveo789",
      youtube: "https://www.youtube.com/channel/UCDisY19zsgvb6vMycNWHvFA",
    },
    url: "https://aveoacademy.az/", mobile_number: "+994706662211",
    city: { id: 1, title: "Bakı" }, address: "Bakı, Mehdi Hüseyn küçəsi 1", latitude: 40.35717134207949, longitude: 49.82639231470553,
    work_days: ["1", "2", "3", "4", "5", "6", "7"],
    main_image_full: "/images/aveoacademy-book-v4.png", cover_image_full: assets + "/profile-cover-v1.webp",
    localProfile: {
      slug: "aveo-academy", coverHeading: "Peşəkar təlim proqramları", intro: "Canlı təlimlər, Self-Study və korporativ proqramlar.", hours: "09:00–18:00", email: "sales@aveoacademy.az", whatsapp: "994706662211",
      programs: "https://aveoacademy.az/catalog",
      portfolio: {
        clientSource: "https://tedu.az/centers/aveo-academy",
        clients: [
          { id: 1, logo: "/images/aveo-portfolio/pasha-technology.svg", name: "PAŞA Technology" },
          { id: 2, logo: "/images/aveo-portfolio/kapital-bank.png", name: "Kapital Bank" },
          { id: 3, logo: "/images/aveo-portfolio/bank-of-baku.png", name: "Bank of Baku" },
          { id: 4, logo: "/images/aveo-portfolio/socar.png", name: "SOCAR" },
          { id: 5, logo: "/images/aveo-portfolio/rinn.svg", name: "Rəqəmsal İnkişaf və Nəqliyyat Nazirliyi" },
          { id: 6, logo: "/images/aveo-portfolio/ikt-lab.png", name: "İKT LAB" },
          { id: 7, name: "Bakı Metropoliteni QSC" },
          { id: 8, name: "Zəfər Muzeyi" },
        ],
        projects: [
          {
            id: 1, clientId: 1, title: "Lean Thinking & Leadership", source, duration: "1 gün · 8 saat",
            description: "Rəhbərlər gündəlik işdən götürülmüş nümunələr üzərində Lean prinsiplərini tətbiq ediblər.",
          },
          {
            id: 2, clientId: 7, title: "Strateji kommunikasiyaların idarə edilməsi", source, duration: "2 gün · 8 saat",
            description: "Əməkdaşlar strateji ünsiyyət və maraqlı tərəflərlə iş üzrə gündə dörd saat təlim keçiblər.",
          },
          {
            id: 3, clientId: 8, title: "Komanda quruculuğu", source, duration: "1 gün · 4 saat",
            description: "İnteraktiv proqramda komanda üzvləri qarşılıqlı etimad və əməkdaşlıq üzərində işləyiblər.",
          },
          {
            id: 4, clientId: 8, title: "Ünsiyyət bacarıqları və effektiv kommunikasiya", source, duration: "1 gün · 4 saat",
            description: "Məşğələdə fikri aydın ifadə etmək və həmkarlarla ünsiyyət qurmaq üsullarına diqqət ayrılıb.",
          },
          {
            id: 5, clientId: 8, title: "Konfliktlərin idarə edilməsi", source, duration: "1 gün · 4 saat",
            description: "Proqram iş yerində yaranan fikir ayrılıqlarını müzakirə etmək və gərginliyi azaltmaq üsullarını əhatə edib.",
          },
        ],
      },
    },
  };
}

export function withLocalBusiness(items: Ownership[]) {
  const center = localTrainingCenter();
  if (!center || items.some(item => item.id === center.id || item.title.trim().toLowerCase().replace(/\s+/g, "") === "aveoacademy")) return items;
  return [center, ...items];
}
