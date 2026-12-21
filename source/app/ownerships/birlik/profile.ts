import { servicesCategory } from "@/features/ownerships/business-cards";
import type { Ownership } from "@/features/ownerships/api";
import brand from "./brand.png";
import symbol from "./symbol.png";

const workDays = ["1", "2", "3", "4", "5", "6"];

// An unpublished preview has no API identity, user permissions or paid subscription.
export const birlikCard = {
  id: 0,
  status: "draft",
  category: servicesCategory,
  title: "Birlik İş Adamları Cəmiyyəti",
  level: "premium",
  recommended: false,
  address: "Bakı, Əhməd Rəcəbli küçəsi 233, Çinar Park Biznes Mərkəzi, bina 6, blok B, 5-ci mərtəbə",
  main_image: symbol.src,
  cover_image: brand.src,
  work_days: workDays,
  work_schedule: {
    timezone: "Asia/Baku",
    days: Object.fromEntries(workDays.map(day => [day, [day === "6" ? "10:00-15:00" : "10:00-18:00"]])),
  },
} satisfies Ownership;

const contactPhone = "+994559090903";

export const profile: Ownership = {
  ...birlikCard,
  slogan: "Sahibkarlar üçün işgüzar görüşlər, biznesin inkişafına peşəkar dəstək və tərəfdaşlıq imkanları.",
  description: [
    "Məqsədimiz sahibkarların qarşılaşdığı problemlərə praktik həllər tapmaqla Azərbaycanda biznes mühitini yaxşılaşdırmaqdır.",
    "Birlik İş Adamları Cəmiyyətində tanışlıq ilk addımdır. Hər sahibkarla biznesini böyütmək üçün nəyə ehtiyacı olduğunu müzakirə edirik. Bəzən bu, etibarlı təchizatçı, bəzən də yeni bazara çıxmaq üçün yerli tərəfdaş olur.",
    "«Tribuna» görüşlərində üzvlər öz məhsul və xidmətlərini təqdim edir, necə bir tərəfdaş axtardıqlarını izah edirlər. Ofis ziyarətlərində bir-birinin işini yaxından tanıyır, əməkdaşlıq görüşlərində isə ortaq layihənin ilk addımlarını planlaşdırırlar.",
    "Birlik Akademiyasının təlimləri və fərdi biznes məsləhətləri üzvlərə öz şirkətlərində tətbiq edə biləcəkləri həlləri seçməyə kömək edir.",
  ].join("\n\n"),
  active_menu_links: ["about", "portfolio"],
  website: "https://www.birlikcemiyyeti.com",
  socials: {
    instagram: "https://www.instagram.com/birlikcemiyyeti/",
    facebook: "https://facebook.com/birlik",
  },
  mobile_number: contactPhone,
  whatsapp: contactPhone,
  email: "birlik@birlikcemiyyeti.com",
};
